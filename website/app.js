const languageButton = document.querySelector("#language-toggle");
const menuButton = document.querySelector("#menu-toggle");
const nav = document.querySelector(".desktop-nav");
const copyButton = document.querySelector("#copy-command");
const command =
  "git clone https://github.com/momkencom/server-driven-ui.git\ncd server-driven-ui\ncorepack enable\npnpm install\npnpm typecheck\npnpm test\npnpm build";
document.querySelector("#year").textContent = new Date().getFullYear();

const translations = {
  en: {
    nav: ["Capabilities", "Architecture", "Packages", "Security"],
    hero: "Interfaces that evolve at the speed of your business.",
    lead: "A reusable, secure Server-Driven UI framework. Ship adaptive enterprise experiences from declarative server schemas — without shipping executable UI code.",
    explore: "Explore the framework",
    source: "View source",
    lang: "العربية",
  },
  ar: {
    nav: ["القدرات", "المعمارية", "الحزم", "الأمان"],
    hero: "واجهات تتطور بسرعة أعمالك.",
    lead: "إطار عمل آمن وقابل لإعادة الاستخدام للواجهات المدفوعة بالخادم. أنشئ تجارب مؤسسية متكيفة انطلاقاً من مخططات وصفية دون إرسال شيفرات تنفيذية إلى المتصفح.",
    explore: "استكشف الإطار",
    source: "عرض المصدر",
    lang: "English",
  },
};
let currentLanguage = "en";
languageButton?.addEventListener("click", () => {
  currentLanguage = currentLanguage === "en" ? "ar" : "en";
  const t = translations[currentLanguage];
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";
  languageButton.textContent = t.lang;
  document
    .querySelectorAll(".desktop-nav a")
    .forEach((link, index) => (link.textContent = t.nav[index]));
  document.querySelector(".hero-lead").textContent = t.lead;
  document.querySelector(
    ".hero-actions .button-primary",
  ).childNodes[0].textContent = t.explore + " ";
  document.querySelector(
    ".hero-actions .button-secondary",
  ).childNodes[0].textContent = t.source + " ";
  document.querySelector(".hero h1").innerHTML =
    currentLanguage === "ar"
      ? 'واجهات تتطور<br><span class="gradient-text">بسرعة أعمالك.</span>'
      : 'Interfaces that<br><span class="gradient-text">evolve at the speed</span><br>of your business.';
});
menuButton?.addEventListener("click", () => {
  const expanded = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!expanded));
  nav.style.display = expanded ? "" : "flex";
  nav.style.flexDirection = "column";
  nav.style.position = "absolute";
  nav.style.top = "69px";
  nav.style.left = "0";
  nav.style.right = "0";
  nav.style.padding = "18px";
  nav.style.background = "#111a2b";
  nav.style.border = "1px solid rgba(166,190,230,.13)";
});
nav?.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    if (window.matchMedia("(max-width: 700px)").matches) {
      nav.style.display = "none";
      menuButton?.setAttribute("aria-expanded", "false");
    }
  }),
);
copyButton?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(command);
    copyButton.innerHTML = "Copied <span>✓</span>";
    window.setTimeout(
      () => (copyButton.innerHTML = "Copy <span>▢</span>"),
      1800,
    );
  } catch {
    copyButton.textContent = "Select command above";
  }
});
