"use strict";

// Only the fictional, fixed scenarios are rendered as markup.
const cases = [
  {
    place: "移动端结算", project: "shop-demo", title: "重复下单",
    voice: "手机上点了两次提交，竟然出了两笔订单。帮我在测试环境复现一下，别动线上。",
    task: "在测试环境复现重复下单，修复后补回归测试。不要改线上数据。",
    check: "同一笔结算只生成一张订单，正常的新订单仍可提交。",
    question: "这次先覆盖哪种重复提交？",
    why: "两种情况的触发方式不同。选一个优先验证，另一个保留为后续检查。",
    choices: [
      { label: "用户连续点了两次", fix: "提交期间锁定按钮，收到响应后解除。", proof: "模拟连续点击 2 次，只发出 1 个请求。", fact: "2 次点击 → 1 个请求", field: "用慢网真机快速连点，确认只有一笔订单。超时重试另测。" },
      { label: "网络超时后自动重试", fix: "同一笔结算重试时沿用原请求标识。", proof: "测试服务收到 2 次同标识请求，只写入 1 笔订单。", fact: "2 次请求 → 1 笔订单", field: "在测试机上断网再重连，核对订单列表。快速连点另测。" }
    ],
    verdict: ["只有一笔", "仍然重复"]
  },
  {
    place: "试点碰头会", project: "pilot-week", title: "试点跟进表",
    voice: "刚开完会。周三我给试点组做演示，周五要收反馈。帮我整理成清单，先别发给大家。",
    task: "在项目里起草一页试点跟进表，写清周三演示和周五收反馈两项工作。只保存在本地。",
    check: "每项都列出负责人、截止日和交付物，未定的负责人先问我。",
    question: "周五的反馈由谁收齐？",
    why: "会上只定了日期。先补上负责人，清单才方便跟进。",
    choices: [
      { label: "产品负责人统一收集", fix: "周三由你做演示，周五产品负责人汇总一份反馈表。", proof: "跟进表包含两行，负责人、日期和交付物均已填写。", fact: "周五 · 一份汇总表", field: "核对产品负责人是否接受安排。清单尚未对外发送。" },
      { label: "各试点组长分别收集", fix: "周三由你做演示，周五各试点组长各交一份清单。", proof: "跟进表已按组拆分，预留组别、负责人和反馈链接。", fact: "周五 · 分组清单", field: "核对组长名单是否完整。清单尚未对外发送。" }
    ],
    verdict: ["安排已核对", "分工要调整"]
  },
  {
    place: "样机工作台", project: "audio-lab", title: "录音截尾",
    voice: "按住说话，刚松手最后一个字就没了。先在电脑上查录音逻辑，别刷我的样机。",
    task: "检查松开按键时录音如何结束，用模拟输入补测试。先别刷机。",
    check: "说明最后一帧有没有被保存，再给一条真机复测方法。",
    question: "哪种说法最容易丢字？",
    why: "短口令和长句走过的缓冲区边界不同。选你刚才遇到的那一种。",
    choices: [
      { label: "只说一个短口令", fix: "松键时保存尚未写满的最后一帧。", proof: "输入 240 个采样点，导出的录音保留 240 个。", fact: "240 / 240 个采样点", field: "待你单独安排刷机后，连说三次「开灯」，检查尾音。" },
      { label: "长句说完立刻松手", fix: "结束录音前，先把队列里的剩余音频写完。", proof: "模拟 10 个完整帧加 1 个尾帧，导出结果共 11 帧。", fact: "11 / 11 帧保留", field: "待你单独安排刷机后，数到十立刻松手，回听「十」字。" }
    ],
    verdict: ["尾音完整", "依然截尾"]
  }
];

const el = id => document.getElementById(id);
const icon = key => '<svg aria-hidden="true" class="icon"><use href="#' + key + '"/></svg>';
let scenario = 0, stage = 0, path = 0, passed = false;

function template(goal, test, limit) {
  return ["要做的事", goal, "", "验收标准", test,
    ...(limit ? ["", "先和我确认", limit] : []),
    "", "请把完成项、验证依据和仍需我复核的部分分开写。"].join("\n");
}

function toki(waiting = false) {
  const bars = [14,28,50,34,68,42,95,70,38,76,85,43,58,35,48,21,10]
    .map((h,i) => `<i style="--peak:${h}%;--offset:-${i*.15}s"></i>`).join("");
  const display = waiting
    ? '<span class="timer">09:41</span><strong class="counter">1 个问题</strong><span class="hint">去 Pebble 或 T3 回答</span><span class="shortcuts">拍照　短片<br>工具　说话</span>'
    : `<span class="timer">00:08</span><div class="wave">${bars}</div><span class="stamp">口述已转写</span>`;
  return `<div class="machine capture">
    <div class="screen"><div class="bar">● TOKI<span>USB</span></div>
    ${display}</div>
    <i class="key"></i><i class="eye"></i><i class="holes"></i></div>`;
}

function pebble(label, heading, top, bottom) {
  return `<div class="machine pebble"><div class="screen">
    <div class="bar">T3 Pebble</div><span class="label">${label}</span>
    <strong>${heading}</strong><span class="marker">${top}</span>
    <span class="marker secondary">${bottom}</span></div></div>`;
}

function report(c, choice) {
  return `<div class="report"><div class="strip"><span>T3 / ${c.project}</span><span>DEMO</span></div>
    <h4>${c.title}</h4><div>${icon("check")} ${choice.label}</div><div>${icon("check")} ${choice.fact}</div>
    <em>${stage === 3 ? "等你在现场核对" : passed ? "已核对本次范围" : "仍有问题 · 待跟进"}</em></div>`;
}

const primary = (action, label) =>
  `<button class="primary" data-action="${action}">${label}${icon("arrow")}</button>`;
const plain = (action, label, sym) =>
  `<button class="plain" data-action="${action}">${icon(sym)}${label}</button>`;
const option = (action, label) =>
  `<button class="option" data-action="${action}">${label}${icon("arrow")}</button>`;

function display(focus = false) {
  const c = cases[scenario], choice = c.choices[path];
  let device, phase, heading, copy, actions;
  if (stage === 0) {
    phase = "Toki · " + c.place;
    heading = "先把现场说清楚。";
    device = toki();
    copy = `<blockquote>“${c.voice}”</blockquote><p>你在 Toki 上预览并发送了这条口述。Mac 已转成文字，现在可以从 Pebble 选取它。</p>`;
    actions = primary("import","导入 Pebble 草稿");
  } else if (stage === 1) {
    phase = "T3 Pebble · 检查草稿";
    heading = "把验收标准也写进去。";
    device = pebble("核对项目",c.title,c.project,"草稿待确认");
    copy = `<p><strong>项目</strong>${c.project}</p><p><strong>目标</strong>${c.task}</p><p><strong>验收</strong>${c.check}</p>
      <p>示例已补全验收标准。实际导入只包含转写和回复要求。</p>`;
    actions = primary("start","确认并模拟创建") + plain("copy","复制草稿","copy");
  } else if (stage === 2) {
    phase = "T3 Pebble · 等你回答";
    heading = c.question;
    device = `<div class="pair">${toki(true)}${pebble("等你回答",c.title,"查看问题","自己回答")}</div>`;
    copy = `<p>${c.why}</p><p>Toki 亮屏提示「1 个问题」。在 Pebble 模拟回复后，提醒会自动消失。</p>`;
    actions = c.choices.map((o,i) => option("path" + i, o.label)).join("");
  } else if (stage === 3) {
    phase = "T3 · 示例结果";
    heading = "电脑做完了，现场呢？";
    device = report(c,choice);
    copy = `<p><strong>完成</strong>${choice.fix}</p><p><strong>依据</strong>${choice.proof}</p>
      <p><strong>复核</strong>${choice.field}</p>`;
    actions = primary("pass",c.verdict[0]) + plain("fail",c.verdict[1],"restart");
  } else {
    phase = "现场复核 · " + (passed ? "本次通过" : "继续跟进");
    heading = passed ? "这一步，可以收尾了。" : "把没解决的部分带回去。";
    device = report(c,choice);
    copy = `<p><strong>核对范围</strong>${choice.label}</p><p><strong>现场反馈</strong>${passed ? c.verdict[0] : c.verdict[1]}。</p>
      <p>${passed ? "把本次选择、验证依据和复核结果放进同一条记录。未覆盖的情况留待下一次验证。" : "把现场反馈、已做的尝试和原始标准放进下一条任务，省去从头解释的时间。"}</p>`;
    actions = primary("copy",passed ? "复制验收记录" : "复制跟进任务") + plain("again","再试一次","restart");
  }

  el("device").innerHTML = device;
  el("story").innerHTML = `<div class="micro">0${stage+1} / ${phase}</div><h3 tabindex="-1">${heading}</h3>${copy}`;
  el("controls").innerHTML = actions;
  el("feedback").replaceChildren();
  document.querySelectorAll(".progressbar i").forEach((bar,i) => {
    bar.className = i === stage ? "current" : i < stage ? "done" : "";
  });
  document.querySelectorAll("[data-case]").forEach(button => {
    button.setAttribute("aria-pressed",Number(button.dataset.case) === scenario ? "true" : "false");
  });
  if (focus) el("story").querySelector("h3").focus({preventScroll:true});
}

function resultText() {
  const c = cases[scenario], choice = c.choices[path];
  if (stage === 1) return template(c.task, c.check, "");
  const summary = [
    "【演示记录】" + c.title,
    "原始标准｜" + c.check,
    "本次范围｜" + choice.label,
    "已做尝试｜" + choice.fix,
    "验证依据｜" + choice.proof,
    "复核方法｜" + choice.field,
    "现场反馈｜" + c.verdict[passed ? 0 : 1]
  ].join("\n");
  return passed ? summary : summary + "\n\n请先复现这个差异，说明剩余原因与下一次如何验证，沿用之前的限制。\n原任务｜" + c.task;
}

async function copyText(text, target) {
  target.replaceChildren();
  try {
    await navigator.clipboard.writeText(text);
    target.textContent = "已复制。请核对项目和内容后再使用。";
  } catch {
    target.textContent = "当前窗口无法自动复制，请复制下方已选中的文字。";
    const box = document.createElement("textarea");
    box.readOnly = true;
    box.value = text;
    box.rows = 5;
    box.setAttribute("aria-label","可复制的全文");
    target.append(box);
    box.select();
  }
}

function restart(index) {
  scenario = index;
  stage = path = 0;
  passed = false;
  display();
}
el("scenarios").addEventListener("click", e => {
  const button = e.target.closest("[data-case]");
  if (button && Number(button.dataset.case) !== scenario) restart(Number(button.dataset.case));
});
el("reset").addEventListener("click", () => restart(scenario));
el("controls").addEventListener("click", e => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "copy") return copyText(resultText(),el("feedback"));
  if (action === "again") { stage = path = 0; passed = false; }
  else {
    if (stage === 2) path = Number(action.slice(-1));
    if (stage === 3) passed = action === "pass";
    stage++;
  }
  display(true);
});
display();

const dialog = el("maker");
if (dialog) {
  document.querySelectorAll(".open-maker").forEach(b => {
    b.addEventListener("click", () => dialog.showModal());
  });
  if (location.hash === "#brief") dialog.showModal();
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  const form = el("brief");
  const readBrief = () => template(...["goal","test","limit"].map(k => form.elements[k].value.trim()));
  const preview = el("review").querySelector("pre");
  preview.textContent = "填写上面的目标和验收标准，就能在这里核对全文。";
  form.addEventListener("input", (e) => {
    preview.textContent = readBrief();
    e.target.setCustomValidity("");
    el("maker-status").replaceChildren();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const fields = form.elements;
    for (const key of ["goal","test"]) {
      if (!fields[key].value.trim()) {
        fields[key].setCustomValidity("请填写这一项。");
        fields[key].reportValidity();
        return;
      }
    }
    copyText(readBrief(), el("maker-status"));
  });
}
