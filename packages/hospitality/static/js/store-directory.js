/*
 * Progressive enhancement of the store directory (cths:storeDirectory). The server renders every
 * store, so visitors without JavaScript, search engines and AI crawlers read the whole directory.
 * This script reveals the filter form the server rendered hidden (sector, floor, name), hides the
 * stores that do not match, shows the "no store" text when none is left, and announces the count
 * in the form's live region. The count's texts (one / other) come translated from the server.
 */
(() => {
  const enhance = (root) => {
    const form = root.querySelector("[data-cths-directory-filters]");
    const items = [...root.querySelectorAll("li[data-name]")];
    const none = root.querySelector("[data-cths-directory-none]");
    const count = root.querySelector("[data-cths-directory-count]");
    if (!form || items.length === 0) return;
    const rules = new Intl.PluralRules(count?.dataset.language || document.documentElement.lang);
    const language = count?.dataset.language || undefined;

    const apply = () => {
      const data = new FormData(form);
      const sector = String(data.get("sector") || "");
      const floor = String(data.get("floor") || "");
      const name = String(data.get("name") || "")
        .trim()
        .toLocaleLowerCase(language);
      let shown = 0;
      for (const item of items) {
        const match =
          (!sector || item.dataset.sectors.split(" ").includes(sector)) &&
          (!floor || item.dataset.floor === floor) &&
          (!name || item.dataset.name.includes(name));
        item.hidden = !match;
        if (match) shown++;
      }
      if (none) none.hidden = shown > 0;
      if (count) {
        const template = rules.select(shown) === "one" ? count.dataset.one : count.dataset.other;
        count.textContent = (template || "").replace("{n}", String(shown));
      }
    };

    form.addEventListener("input", apply);
    form.addEventListener("change", apply);
    form.addEventListener("reset", () => setTimeout(apply));
    form.addEventListener("submit", (event) => event.preventDefault());
    form.hidden = false;
    apply();
  };

  const start = () => document.querySelectorAll("[data-cths-directory]").forEach(enhance);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
