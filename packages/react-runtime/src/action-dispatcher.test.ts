import { describe, expect, it, vi } from "vitest";
import type { UiAction } from "@momken/sdui-core";
import { createActionDispatcher } from "./action-dispatcher.js";

const context = {
  documentId: "student-profile",
  nodeId: "save-button",
  locale: "ar",
};

const action: UiAction = {
  id: "save",
  type: "submit",
  target: "student.save",
  payload: { source: "profile" },
};

describe("createActionDispatcher", () => {
  it("calls only the application handler explicitly allow-listed for the target and type", async () => {
    const save = vi.fn();
    const dispatch = createActionDispatcher({
      "student.save": { submit: save },
    });

    await dispatch(action, context);

    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith(action, context);
  });

  it("rejects an action target that is not registered", async () => {
    const dispatch = createActionDispatcher({});

    await expect(dispatch(action, context)).rejects.toThrow(
      "Action is not allow-listed",
    );
  });

  it("rejects action types not enabled for a registered target", async () => {
    const dispatch = createActionDispatcher({
      "student.save": { refresh: vi.fn() },
    });

    await expect(dispatch(action, context)).rejects.toThrow(
      "Action is not allow-listed",
    );
  });

  it("rejects actions without an explicit target", async () => {
    const dispatch = createActionDispatcher({
      "student.save": { submit: vi.fn() },
    });

    await expect(
      dispatch({ ...action, target: undefined }, context),
    ).rejects.toThrow("Action target is required");
  });

  it("rejects unsafe allow-list target identifiers", () => {
    expect(() =>
      createActionDispatcher({
        constructor: { submit: vi.fn() },
      }),
    ).toThrow(TypeError);
  });
});
