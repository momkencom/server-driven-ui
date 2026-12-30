import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const DEFAULT_ALLOWED_ORIGINS = [
  "http://127.0.0.1:4173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
];

const MAX_BODY_BYTES = 64 * 1024;
const DOCUMENT_FILES = {
  "employees.create": "../../examples/documents/employee-form.json",
  "employees.list": "../../examples/documents/data-grid.json",
  "operations.dashboard": "../../examples/documents/dashboard.json",
};

const DEFAULT_DEPARTMENTS = [
  { value: "engineering", label: { en: "Engineering", ar: "الهندسة" } },
  { value: "finance", label: { en: "Finance", ar: "المالية" } },
  { value: "science", label: { en: "Science", ar: "العلوم" } },
  {
    value: "human-resources",
    label: { en: "Human Resources", ar: "الموارد البشرية" },
  },
];

const DEFAULT_EMPLOYEES = [
  {
    id: "emp-001",
    employeeCode: "EMP-001",
    fullName: "Mona Ali",
    departmentName: "Science",
    status: "Active",
  },
  {
    id: "emp-002",
    employeeCode: "EMP-002",
    fullName: "Omar Saleh",
    departmentName: "Engineering",
    status: "Active",
  },
  {
    id: "emp-003",
    employeeCode: "EMP-003",
    fullName: "Sara Ahmed",
    departmentName: "Finance",
    status: "On leave",
  },
  {
    id: "emp-004",
    employeeCode: "EMP-004",
    fullName: "Khaled Nasser",
    departmentName: "Human Resources",
    status: "Active",
  },
  {
    id: "emp-005",
    employeeCode: "EMP-005",
    fullName: "Aisha Mohammed",
    departmentName: "Science",
    status: "Inactive",
  },
];

function loadExampleDocuments() {
  return Object.fromEntries(
    Object.entries(DOCUMENT_FILES).map(([id, relativePath]) => [
      id,
      JSON.parse(
        readFileSync(new URL(relativePath, import.meta.url), "utf8"),
      ),
    ]),
  );
}

function sendJson(response, status, payload, extraHeaders = {}) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...extraHeaders,
  });
  response.end(JSON.stringify(payload));
}

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJsonBody(request, maxBodyBytes) {
  const contentType = request.headers["content-type"] ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    const error = new Error("Content-Type must be application/json.");
    error.status = 415;
    error.code = "UNSUPPORTED_MEDIA_TYPE";
    throw error;
  }

  const chunks = [];
  let size = 0;
  let tooLarge = false;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      tooLarge = true;
      continue;
    }
    chunks.push(chunk);
  }
  if (tooLarge) {
    const error = new Error("Request body exceeds the configured size limit.");
    error.status = 413;
    error.code = "BODY_TOO_LARGE";
    throw error;
  }

  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!isRecord(parsed)) throw new Error("JSON body must be an object.");
    return parsed;
  } catch {
    const error = new Error("Request body must be a valid JSON object.");
    error.status = 400;
    error.code = "INVALID_JSON";
    throw error;
  }
}

function decodeRouteSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

function getOffset(cursor) {
  if (cursor === undefined) return 0;
  if (typeof cursor !== "string" || !/^[A-Za-z0-9_-]{1,24}$/.test(cursor)) {
    return undefined;
  }
  const decoded = Buffer.from(cursor, "base64url").toString("utf8");
  if (!/^\d{1,8}$/.test(decoded)) return undefined;
  return Number(decoded);
}

function filterLovOptions(options, query, locale) {
  const normalized = query.trim().toLocaleLowerCase(locale);
  if (!normalized) return options;
  return options.filter((option) =>
    option.label[locale].toLocaleLowerCase(locale).includes(normalized),
  );
}

function filterGridRows(rows, input) {
  let result = [...rows];
  if (typeof input.search === "string" && input.search.trim()) {
    const query = input.search.trim().toLocaleLowerCase("en");
    result = result.filter((row) =>
      [row.employeeCode, row.fullName, row.departmentName, row.status].some(
        (value) => value.toLocaleLowerCase("en").includes(query),
      ),
    );
  }

  if (Array.isArray(input.filters)) {
    for (const filter of input.filters) {
      if (!isRecord(filter) || typeof filter.field !== "string") continue;
      if (
        !["employeeCode", "fullName", "departmentName", "status"].includes(
          filter.field,
        )
      ) {
        continue;
      }
      const value = filter.value;
      if (filter.operator === "contains" && typeof value === "string") {
        result = result.filter((row) =>
          row[filter.field]
            .toLocaleLowerCase("en")
            .includes(value.toLocaleLowerCase("en")),
        );
      } else if (filter.operator === "eq" && typeof value === "string") {
        result = result.filter((row) => row[filter.field] === value);
      }
    }
  }

  if (Array.isArray(input.sort)) {
    const sort = input.sort.find(
      (item) =>
        isRecord(item) &&
        ["employeeCode", "fullName", "departmentName", "status"].includes(
          item.field,
        ) &&
        (item.direction === "asc" || item.direction === "desc"),
    );
    if (sort) {
      const factor = sort.direction === "desc" ? -1 : 1;
      result.sort((left, right) =>
        left[sort.field].localeCompare(right[sort.field]) * factor,
      );
    }
  }
  return result;
}

export function createMockApiServer(options = {}) {
  const documents = options.documents ?? loadExampleDocuments();
  const employees = options.employees ?? DEFAULT_EMPLOYEES;
  const departments = options.departments ?? DEFAULT_DEPARTMENTS;
  const allowedOrigins = new Set(
    options.allowedOrigins ?? DEFAULT_ALLOWED_ORIGINS,
  );
  const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;

  return createServer((request, response) => {
    void (async () => {
      const origin = request.headers.origin;
      const corsHeaders = {};
      if (origin) {
        if (!allowedOrigins.has(origin)) {
          sendJson(response, 403, {
            code: "CORS_ORIGIN_DENIED",
            message: "This origin is not allowed by the local mock API.",
          });
          return;
        }
        corsHeaders["access-control-allow-origin"] = origin;
        corsHeaders.vary = "Origin";
      }

      if (request.method === "OPTIONS") {
        response.writeHead(204, {
          ...corsHeaders,
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type, authorization",
          "access-control-max-age": "600",
        });
        response.end();
        return;
      }

      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (request.method === "GET" && url.pathname === "/health") {
        sendJson(response, 200, {
          status: "ok",
          service: "momken-sdui-mock-api",
          protocolVersion: "1.0",
        }, corsHeaders);
        return;
      }

      const documentMatch = url.pathname.match(
        /^\/v1\/sdui\/documents\/([^/]+)$/,
      );
      if (request.method === "GET" && documentMatch) {
        const documentId = decodeRouteSegment(documentMatch[1]);
        const document = documentId ? documents[documentId] : undefined;
        if (!document) {
          sendJson(response, 404, {
            code: "DOCUMENT_NOT_FOUND",
            message: "The requested UI document does not exist.",
          }, corsHeaders);
          return;
        }
        sendJson(response, 200, document, corsHeaders);
        return;
      }

      const actionMatch = url.pathname.match(/^\/v1\/sdui\/actions\/([^/]+)$/);
      if (request.method === "POST" && actionMatch) {
        const actionId = decodeRouteSegment(actionMatch[1]);
        if (!actionId || !/^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/.test(actionId)) {
          sendJson(response, 400, {
            code: "INVALID_ACTION_ID",
            message: "The action identifier is invalid.",
          }, corsHeaders);
          return;
        }
        const body = await readJsonBody(request, maxBodyBytes);
        if (body.actionId !== actionId) {
          sendJson(response, 400, {
            code: "ACTION_ID_MISMATCH",
            message: "The action route ID must match the request actionId.",
          }, corsHeaders);
          return;
        }
        if (typeof body.requestId !== "string" || !isRecord(body.input ?? {})) {
          sendJson(response, 400, {
            code: "INVALID_ACTION_REQUEST",
            message:
              "The action request is missing requestId or has an invalid input.",
          }, corsHeaders);
          return;
        }
        sendJson(response, 200, {
          requestId: body.requestId,
          status: "completed",
          result: {
            message: "Mock action completed",
            recordId: "mock-employee-001",
          },
        }, corsHeaders);
        return;
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/sdui/queries/lov/search"
      ) {
        const body = await readJsonBody(request, maxBodyBytes);
        if (
          body.sourceId !== "departments" ||
          (body.locale !== "ar" && body.locale !== "en") ||
          typeof body.query !== "string"
        ) {
          sendJson(response, 400, {
            code: "INVALID_QUERY",
            message:
              "The LOV search request is invalid or uses an unknown source.",
          }, corsHeaders);
          return;
        }
        sendJson(response, 200, {
          items: filterLovOptions(departments, body.query, body.locale),
          hasMore: false,
        }, corsHeaders);
        return;
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/sdui/queries/lov/hydrate"
      ) {
        const body = await readJsonBody(request, maxBodyBytes);
        if (
          body.sourceId !== "departments" ||
          (body.locale !== "ar" && body.locale !== "en") ||
          !Array.isArray(body.values) ||
          body.values.some((value) => typeof value !== "string")
        ) {
          sendJson(response, 400, {
            code: "INVALID_QUERY",
            message:
              "The LOV hydration request is invalid or uses an unknown source.",
          }, corsHeaders);
          return;
        }
        const requested = new Set(body.values);
        sendJson(response, 200, {
          items: departments.filter((option) => requested.has(option.value)),
          hasMore: false,
        }, corsHeaders);
        return;
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/sdui/queries/grid"
      ) {
        const body = await readJsonBody(request, maxBodyBytes);
        if (
          body.dataSourceId !== "employees.list" ||
          !Number.isInteger(body.pageSize) ||
          body.pageSize < 1 ||
          body.pageSize > 100
        ) {
          sendJson(response, 400, {
            code: "INVALID_QUERY",
            message: "The grid query is invalid or uses an unknown source.",
          }, corsHeaders);
          return;
        }
        const offset = getOffset(body.cursor);
        if (offset === undefined) {
          sendJson(response, 400, {
            code: "INVALID_CURSOR",
            message: "The grid cursor is invalid.",
          }, corsHeaders);
          return;
        }
        const filtered = filterGridRows(employees, body);
        const rows = filtered.slice(offset, offset + body.pageSize);
        const nextOffset = offset + rows.length;
        const hasMore = nextOffset < filtered.length;
        sendJson(response, 200, {
          rows,
          hasMore,
          ...(hasMore
            ? {
                nextCursor: Buffer.from(String(nextOffset)).toString("base64url"),
              }
            : {}),
        }, corsHeaders);
        return;
      }

      if (url.pathname.startsWith("/v1/sdui/")) {
        sendJson(response, 405, {
          code: "METHOD_NOT_ALLOWED",
          message: "The HTTP method is not supported for this SDUI route.",
        }, corsHeaders);
        return;
      }

      sendJson(response, 404, {
        code: "ROUTE_NOT_FOUND",
        message: "The requested mock API route does not exist.",
      }, corsHeaders);
    })().catch((error) => {
      if (response.headersSent || response.destroyed) return;
      sendJson(
        response,
        Number.isInteger(error.status) ? error.status : 500,
        {
          code: error.code ?? "INTERNAL_ERROR",
          message:
            error.status === 500
              ? "The mock API encountered an unexpected error."
              : error.message,
        },
      );
    });
  });
}

export function startMockApiServer(options = {}) {
  const server = createMockApiServer(options);
  const host = options.host ?? process.env.HOST ?? "127.0.0.1";
  const port = Number(options.port ?? process.env.PORT ?? 3000);
  server.listen(port, host, () => {
    const address = server.address();
    const actualPort =
      typeof address === "object" && address ? address.port : port;
    process.stdout.write(
      `Momken SDUI Mock API listening on http://${host}:${actualPort}\n`,
    );
  });
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  startMockApiServer();
}
