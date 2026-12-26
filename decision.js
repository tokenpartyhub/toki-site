"use strict";

// A local walkthrough. The examples are scripted, and user input stays in text nodes.
(() => {
  const lab = document.querySelector(".lab");
  const screen = document.querySelector("#step");
  const controls = document.querySelector("#choices");
  const drawing = document.querySelector("#diagram-caption");
  const question = "外壳四角容易开裂。整体加厚，还是维持原样？";
  const initial = screen.innerHTML;
  const proposal = "只加固四角，先出图，别打印。";
  const captions = {
    base: "橙色标出需要检查的四角",
    whole: "方案 A · 沿整圈边缘加厚",
    original: "方案 B · 保留原来的壁厚",
    corners: "第三种方案 · 只加固四角",
    custom: "原始外壳 · 自拟答复"
  };
  let mode = "base";
  let timer;

  function svg(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
  }
  function button(key, label, style = "action", symbol = "") {
    return '<button type="button" class="' + style + '" data-do="' + key + '">' +
      (symbol ? svg(symbol) : "") + label + '</button>';
  }

  function render(text, actions, shape, focus = true) {
    mode = shape;
    lab.dataset.shape = mode;
    drawing.textContent = captions[mode];
    screen.innerHTML = text;
    controls.innerHTML = actions;
    if (!focus) return;
    const heading = screen.querySelector("h3");
    heading.focus({preventScroll:true});
    const top = heading.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight - 150 || controls.getBoundingClientRect().bottom > window.innerHeight + 32)
      lab.querySelector(".decision").scrollIntoView({block:"start"});
  }

  function start(focus = true) {
    clearTimeout(timer);
    render(initial,
      '<div class="paths">' +
        button("whole", "<b>A</b> 整体加厚", "path") +
        button("original", "<b>B</b> 维持原样", "path") +
      '</div>' +
      button("ask", "追问「只加固四角可以吗？」", "action", "wave") +
      button("write", "用自己的话回答", "subtle", "edit"), "base", focus);
  }

  function discuss(again) {
    const prompt = again ? "怎么避免返工？" : "只加固四角可以吗？";
    const reply = again ? "先让 AI 画一张角位剖面图。看清加强筋和螺柱的间隙，再决定要不要打印试片。"
                        : "可以先试角位加筋，直边保持原来的厚度。需要先看加强筋会不会碰到螺柱。";
    render('<p class="phase">讨论中 · 原题还没收到答复</p>' +
      '<h3 tabindex="-1">' + prompt + '</h3><p class="reply">' + reply + '</p>',
      button("propose", "核对「先出图，别打印」", "action", "edit") +
      (again ? "" : button("again", "继续问「怎么避免返工？」", "subtle", "talk")) +
      button("back", "回原题", "subtle"), "corners");
  }

  function review(shape) {
    const drafts = {whole:"整体加厚，先出图确认。", original:"维持原样，先检查开裂原因。", corners:proposal, custom:""};
    render('<p class="phase">核对原题 · 外壳打样</p>' +
      '<h3 class="original" tabindex="-1">' + question + '</h3>' +
      '<label for="draft">你的答复 · 可修改</label>' +
      '<textarea id="draft" maxlength="120" autocomplete="off" rows="2" placeholder="写下方案和不能做的事…" required></textarea>',
      button("send","模拟长按发送","action","check") +
      button("stale","模拟电脑已答","subtle") +
      button("back","回原题","subtle"), shape);
    const draft = document.querySelector("#draft");
    draft.value = drafts[shape];
    draft.oninput = () => draft.setCustomValidity("");
    if (!draft.value) draft.focus();
  }

  function finish(stale, value) {
    clearTimeout(timer);
    const title = stale ? "电脑已答，旧草稿作废。" : "原题收到了你的回答。";
    const result = stale ? "这条草稿没有发出。Toki 不会把过期的回答当成新任务交给 AI。"
                         : "只有这句答复回到了原问题，讨论过程留在外面。网页没有改动图纸或启动打印。";
    render('<p class="phase">模拟结果 · ' + (stale ? "已拦截" : "已回复") + '</p>' +
      '<h3 tabindex="-1">' + title + '</h3><blockquote></blockquote><p class="reply">' + result + '</p>',
      '<a class="action" href="#progress">查看真实测试进展' + svg("down") + '</a>' +
      button("back","再答一次","subtle","reset-icon"), mode);
    screen.querySelector("blockquote").textContent = value;
  }

  document.querySelector("#restart").addEventListener("click", () => start());
  controls.addEventListener("click", (event) => {
    const action = event.target.closest("button[data-do]")?.dataset.do;
    if (action === "back") start();
    if (action === "ask" || action === "again") discuss(action === "again");
    if (action === "whole" || action === "original") review(action);
    if (action === "propose") review("corners");
    if (action === "write") review("custom");
    if (action === "stale" || action === "send") {
      const input = document.querySelector("#draft");
      const answer = input.value.trim();
      if (action === "stale") return finish(true, answer);
      if (!answer) {
        input.setCustomValidity("请先写下要回复的内容。");
        input.reportValidity();
        return;
      }
      input.readOnly = true;
      const submit = controls.querySelector('[data-do="send"]');
      submit.disabled = true;
      submit.textContent = "正在核对原题…";
      // Leave the other path available to demonstrate a computer answer arriving first.
      timer = setTimeout(() => finish(false, answer), 850);
    }
  });
  start(false);
})();
