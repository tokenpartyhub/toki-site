// Read preferences before styles load. A share link can select a language
// without overwriting the reader's own choice.
const toki = (() => {
  "use strict";
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const key = name => "toki.site." + name;
  function read(name) {
    try { return localStorage.getItem(key(name)); } catch { return null; }
  }
  function save(name, value) {
    try { localStorage.setItem(key(name), value); } catch { /* Private window */ }
  }
  const param = new URL(location.href).searchParams.get("lang");
  const preferred = [param, read("lang")].find(x => x === "en" || x === "zh");
  let lang = preferred || (/^zh\b/i.test(navigator.language) ? "zh" : "en");
  let mode = read("theme");
  if (!["light", "dark"].includes(mode)) mode = "system";
  const pick = (zh, en) => lang === "en" ? en : zh;
  root.lang = pick("zh-CN", "en");

  function setTheme() {
    const dark = mode === "dark" || (mode === "system" && media.matches);
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.appearance = mode;
    document.querySelector('meta[name="theme-color"]').content = dark ? "#102421" : "#f5eee5";
    document.querySelectorAll(".appearance select").forEach(el => { el.value = mode; });
  }
  setTheme();
  if (media.addEventListener) media.addEventListener("change", setTheme);
  else media.addListener(setTheme);

  // Only translate marked text nodes and attributes, never an input's value.
  const translations = [];
  function registerLabels() {
    for (const attr of ["", "aria-label", "alt", "placeholder", "content", "href"]) {
      const name = attr ? "data-en-" + attr : "data-en";
      document.querySelectorAll("[" + name + "]").forEach(el => {
        const zh = attr ? el.getAttribute(attr) : el.textContent;
        const en = el.getAttribute(name);
        translations.push(() => {
          const value = pick(zh, en);
          if (attr) el.setAttribute(attr, value);
          else el.textContent = value;
        });
      });
    }
  }

  function localize() {
    root.lang = pick("zh-CN", "en");
    translations.forEach(fn => fn());
    document.querySelectorAll("a[data-home]").forEach(link => {
      link.href = "./?lang=" + lang;
    });
    document.querySelectorAll(".preferences").forEach(group => {
      const button = group.querySelector(".language");
      button.lang = pick("en", "zh-CN");
      button.querySelector("span").textContent = pick("EN", "中文");
      button.title = pick("Switch to English", "切换到中文");
      button.setAttribute("aria-label", button.querySelector("span").textContent + " · " + button.title);
      const menu = group.querySelector("select");
      const label = pick("外观", "Appearance");
      menu.setAttribute("aria-label", label);
      menu.title = label + " · " + menu.selectedOptions[0].textContent;
    });
  }

  function switchLanguage() {
    lang = pick("en", "zh");
    save("lang", lang);
    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(history.state, "", url);
    } catch { /* Storage and history may be restricted in embedded browsers. */ }
    localize();
    document.dispatchEvent(new Event("toki-language"));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".preferences").forEach(group => {
      group.innerHTML = `
        <button type="button" class="language">
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M3 12h18"/></svg>
          <span></span>
        </button>
        <label class="appearance">
          <svg class="icon system" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/></svg>
          <svg class="icon light" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.3"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5"/></svg>
          <svg class="icon dark" aria-hidden="true" viewBox="0 0 24 24"><path d="M21 14a9 9 0 1 1-11-11 8.5 8.5 0 0 0 11 11Z"/></svg>
          <svg class="icon caret" aria-hidden="true" viewBox="0 0 12 12"><path d="m2 4 4 4 4-4"/></svg>
          <select>
            <option value="system" data-en="Use system setting">跟随系统</option>
            <option value="light" data-en="Light">浅色模式</option>
            <option value="dark" data-en="Dark">深色模式</option>
          </select>
        </label>`;
      group.querySelector(".language").addEventListener("click", switchLanguage);
      group.querySelector("select").addEventListener("change", event => {
        mode = event.target.value;
        save("theme", mode);
        setTheme();
        document.querySelectorAll(".appearance select").forEach(menu => {
          menu.title = menu.getAttribute("aria-label") + " · " + menu.selectedOptions[0].textContent;
        });
      });
    });
    registerLabels();
    setTheme();
    localize();
  });
  return {pick};
})();
