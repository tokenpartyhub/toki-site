"use strict";

// Both views are the same fictional festival. Nothing leaves this page.
(() => {
  const {pick} = toki;
  const screens = document.querySelectorAll(".device-ui");
  const cinema = document.querySelector(".cinema");
  const rows = Array.from(document.querySelectorAll("#schedule li"));
  const byId = id => document.getElementById(id);
  const events = {
    talk: ["导演分享", "Director talk"],
    film: ["短片放映", "Short film"],
    gallery: ["海报展览", "Poster exhibit"]
  };
  const programs = {
    original: ["talk", "film", "gallery"],
    film: ["film", "talk", "gallery"],
    gallery: ["gallery", "talk", "film"]
  };
  const drafts = {
    film: {
      intro: ["欢迎来到周末影展！今天先看一部短片。灯光亮起时，导演会来和大家聊聊镜头背后的故事。",
              "Welcome to Weekend Cinema! We’ll start with a short film. When the lights come up, the director will join us for a look behind the scenes."],
      team: ["14:00 开片，14:20 把话筒交给导演，14:40 引导观众看海报。15:00 散场。",
             "Roll the film at 14:00. Hand the mic to the director at 14:20. Open the exhibit at 14:40. Wrap at 15:00."]
    },
    gallery: {
      intro: ["欢迎来到周末影展！先去展厅挑一张喜欢的海报吧。两点二十，我们回到放映厅，听导演聊聊这部短片。",
              "Welcome to Weekend Cinema! Pick a favorite poster in the gallery, then meet us back here at 14:20 to hear from the director."],
      team: ["14:00 开放展厅。14:20 导演在放映厅开讲，放映组改到 14:40 开片。15:00 散场。",
             "Open the exhibit at 14:00. The director speaks in the theater at 14:20. Move the screening to 14:40. Wrap at 15:00."]
    }
  };
  let opened = false;
  let program = "original";
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const action = (name, text, symbol, quiet = false) =>
    `<button type="button" data-action="${name}" class="${quiet ? "quiet" : "touch"}">${icon(symbol)}${text}</button>`;

  function renderDevice(screen) {
    const hero = screen.closest(".handset").dataset.unit === "hero";
    const title = pick("周末影展 · 示例", "Cinema demo");
    let content;
    if (hero && !opened) {
      content = `<div class="home-screen">
        <strong>13:58</strong>${icon("wave")}
        <p>${title}</p>
        <button class="touch alert" type="button" data-action="open">
          <i></i>${pick("1 个问题","1 question")}<span aria-hidden="true">›</span>
        </button>
        <small>${icon("hand")}${pick("点开看看","Tap to open")}</small>
      </div>`;
    } else if (program === "original") {
      content = `<div class="question-screen">
        <p>${title}</p>
        <strong>${pick("导演晚到20分钟<br>先安排什么？","Director’s late.<br>What goes first?")}</strong>
        ${action("film",pick("先放短片","Film first"),"projector")}
        ${action("gallery",pick("先看展览","Exhibit first"),"art",true)}
      </div>`;
    } else {
      const alt = program === "film" ? "gallery" : "film";
      const change = program === "film" ? pick("改看展览","Exhibit first") : pick("改放短片","Film first");
      const primary = hero
        ? `<a class="touch" href="#demo">${pick("查看新流程","See program")}${icon("down")}</a>`
        : action(alt,change,alt === "gallery" ? "art" : "projector");
      content = `<div class="result-screen">
        <p>${icon("check")}${pick("已更新流程","Updated")}</p>
        <strong>14:00<br>${pick(...events[program])}</strong>
        ${primary}
        ${action("reset",pick("重选","Reset"),"reset-icon",true)}
      </div>`;
    }
    screen.innerHTML = `<div class="status-line"><span>● TOKI</span>${hero && !opened ? icon("power") : "13:58"}</div>${content}`;
  }

  function render(previous = program) {
    const revised = program !== "original";
    cinema.dataset.program = program;
    screens.forEach(renderDevice);
    byId("edition").textContent = revised ? pick("新版流程","Revised") : pick("原定流程","Original");
    byId("guide").textContent = revised
      ? pick("轻点屏幕，换个安排","Tap the screen to change plans")
      : pick("在 Toki 屏幕上点选","Choose on Toki’s screen");
    byId("drafts").hidden = !revised;
    byId("script").textContent = revised ? pick(...drafts[program].intro) : "";
    byId("message").textContent = revised ? pick(...drafts[program].team) : "";
    rows.forEach((row, i) => {
      const event = programs[program][i];
      const text = row.querySelector("span");
      text.textContent = pick(...events[event]);
      row.classList.toggle("changed", event !== programs.original[i]);
      if (text.animate && programs[previous][i] !== event && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        text.animate([{transform:"translateY(5px)",opacity:.25},{transform:"none",opacity:1}],{duration:260});
      }
    });
  }

  screens.forEach(screen => screen.addEventListener("click", e => {
    const button = e.target.closest("[data-action]") || screen.querySelector(".alert");
    if (!button) return;
    const action = button.dataset.action;
    const previous = program;
    opened = true;
    program = action === "film" || action === "gallery" ? action : "original";
    render(previous);
    if (e.detail === 0) screen.querySelector(".touch").focus({preventScroll:true});
    if (screen.closest('[data-unit="demo"]') && program !== "original") {
      const box = cinema.getBoundingClientRect();
      if (box.bottom > innerHeight || box.top < 0) {
        cinema.scrollIntoView({block:box.height > innerHeight ? "end" : "center"});
      }
    }
  }));
  document.addEventListener("toki-language", () => render());
  render();
})();
