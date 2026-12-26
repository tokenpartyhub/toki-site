"use strict";

// Both choices are illustrative. No project, microphone or external service is used.
(() => {
  const stories = {
    film: {
      order: ["短片放映", "导演分享", "海报展览"],
      intro: "欢迎来到周末影展！今天我们先看短片，灯光亮起时，导演会来和大家聊聊镜头背后的故事。",
      team: "放映组请在 14:00 开片。14:20 把话筒交给导演，14:40 引导观众去看海报。15:00 散场。",
      alternate: "gallery",
      switchLabel: "换成先看展览"
    },
    gallery: {
      order: ["海报展览", "导演分享", "短片放映"],
      intro: "欢迎来到周末影展！先到展厅挑一张你最喜欢的海报吧。两点二十，我们回到放映厅，听导演讲讲这部短片。",
      team: "展厅请在 14:00 开放。14:20 导演在放映厅开讲，放映组改到 14:40 开片。15:00 散场。",
      alternate: "film",
      switchLabel: "换成先放短片"
    }
  };
  const get = id => document.getElementById(id);
  const cinema = document.querySelector(".cinema");
  const rows = Array.from(get("schedule").children);
  const original = rows.map(row => row.querySelector("span").textContent);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function show(choice) {
    const story = stories[choice];
    const order = story ? story.order : original;
    const before = rows.map(row => row.querySelector("span").textContent);

    cinema.dataset.program = choice;
    get("edition").textContent = story ? "新版流程" : "原定流程";
    get("prompt").hidden = !!story;
    get("answer").hidden = !story;
    if (story) {
      get("result").textContent = "先" + (choice === "film" ? "放短片" : "看展览") + "，两份草稿已备好。";
      get("script").textContent = story.intro;
      get("message").textContent = story.team;
      get("other").textContent = story.switchLabel;
    }

    rows.forEach((row, i) => {
      const title = row.querySelector("span");
      title.textContent = order[i];
      row.classList.toggle("changed", order[i] !== original[i]);
      // Keep time slots fixed. Reveal only the entries that changed.
      if (!reduceMotion.matches && title.animate && before[i] !== order[i]) {
        const distance = Math.sign(before.indexOf(order[i]) - i) * 6;
        title.animate([
          { transform: "translateY(" + distance + "px)", opacity: 0.25 },
          { transform: "translateY(0)", opacity: 1 }
        ], { duration: 300, easing: "ease-out" });
      }
    });

    const heading = get(story ? "result" : "question");
    heading.focus({ preventScroll: true });
    const { top, bottom, height } = cinema.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) {
      // On small screens keep the revised times and the next action visible together.
      cinema.scrollIntoView({ block: height <= innerHeight ? "center" : "end" });
    }
  }

  document.querySelectorAll("[data-choice]").forEach(button => {
    button.addEventListener("click", () => show(button.dataset.choice));
  });
  get("other").addEventListener("click", () => show(stories[cinema.dataset.program].alternate));
  get("reset").addEventListener("click", () => show("original"));
})();
