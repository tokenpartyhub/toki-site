"use strict";

// Only the fictional, fixed scenarios are rendered as markup.
const chineseCases = [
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

const englishCases = [
  {
    place:"Mobile checkout", project:"shop-demo", title:"Double orders",
    voice:"I tapped twice on my phone and got two orders. Can you reproduce that in staging? Leave the live site alone.",
    task:"Reproduce the duplicate order in staging, fix it and add a regression test. Leave production data alone.",
    check:"One checkout creates one order. A new checkout should still work.",
    question:"Which cause should we check first?",
    why:"Both can create duplicate orders. Pick one to test now and keep the other for later.",
    choices:[
      {label:"Two quick taps", fix:"Lock the button while the request is in progress.", proof:"Two quick taps sent one request.", fact:"2 taps → 1 request", field:"Try two quick taps on a phone with a slow connection. Check for a single order. Test timeouts separately."},
      {label:"An automatic retry", fix:"Reuse the original request ID on a retry.", proof:"Two requests with the same ID created one order on the test server.", fact:"2 requests → 1 order", field:"Disconnect the phone during checkout, reconnect and check the order list. Test rapid taps separately."}
    ],
    verdict:["One order","Still getting two"]
  },
  {
    place:"Pilot meeting", project:"pilot-week", title:"Pilot plan",
    voice:"We’ve just wrapped up. I’ll give the pilot group a demo on Wednesday, and we need feedback by Friday. Make a checklist. Don’t send it yet.",
    task:"Draft a one-page plan for Wednesday’s demo and Friday’s feedback. Keep it local.",
    check:"List an owner, a deadline and a deliverable for each item. Ask me about unassigned tasks.",
    question:"Who should collect feedback on Friday?",
    why:"We know the date. We still need someone to own the follow-up.",
    choices:[
      {label:"The product lead", fix:"You run the Wednesday demo. The product lead compiles feedback on Friday.", proof:"Both tasks have an owner, a deadline and a deliverable.", fact:"Friday · One summary", field:"Confirm that the product lead can take this on. The plan is still a draft."},
      {label:"Each group lead", fix:"You run the Wednesday demo. Each group lead submits a summary on Friday.", proof:"The plan has a row per group with an owner and a feedback link.", fact:"Friday · By group", field:"Check the list of leads and the group assignments. The plan is still a draft."}
    ],
    verdict:["Plan confirmed","Reassign tasks"]
  },
  {
    place:"Audio lab", project:"audio-lab", title:"Clipped audio",
    voice:"The last word cuts off as soon as I let go. Check the recording code on the computer first. Don’t update my device.",
    task:"Check how recording ends on release. Add tests with simulated audio. Leave the device unchanged.",
    check:"Show whether the last frame was saved. Include a way to check on the device.",
    question:"When does the last word go missing?",
    why:"Short commands and long sentences can end at different points in the audio buffer.",
    choices:[
      {label:"After a short command", fix:"Save the incomplete final frame on release.", proof:"The recording kept all 240 input samples.", fact:"240 of 240 samples", field:"After a separately approved update, say “Lights on” three times. Listen for the end of each clip."},
      {label:"Just after a long sentence", fix:"Finish writing the queued audio before stopping.", proof:"The file retained 10 full frames and one partial frame.", fact:"All 11 frames saved", field:"After a separately approved update, count to ten and release immediately. Listen for the end of “ten.”"}
    ],
    verdict:["Full recording","Still cut off"]
  }
];
const {pick} = toki;
let cases = pick(chineseCases, englishCases);


const el = id => document.getElementById(id);
const icon = key => '<svg aria-hidden="true" class="icon"><use href="#' + key + '"/></svg>';
let scenario = 0, stage = 0, path = 0, passed = false;

function template(goal, test, limit) {
  if (document.documentElement.lang === "en") {
    return ["Task", goal, "", "How to verify", test,
      ...(limit ? ["", "Ask me first", limit] : []),
      "", "Report what you finished, the evidence and anything I still need to check separately."].join("\n");
  }
  return ["要做的事", goal, "", "验收标准", test,
    ...(limit ? ["", "先和我确认", limit] : []),
    "", "请把完成项、验证依据和仍需我复核的部分分开写。"].join("\n");
}

function handset(waiting = false) {
  const bars = [14,28,50,34,68,42,95,70,38,76,85,43,58,35,48,21,10]
    .map((h,i) => `<i style="--peak:${h}%;--offset:-${i*.15}s"></i>`).join("");
  const display = waiting
    ? pick('<span class="timer">09:41</span><strong class="counter">1 个问题</strong><span class="hint">去 Pebble 或 T3 回答</span><span class="shortcuts">拍照　短片<br>工具　说话</span>',
      '<span class="timer">09:41</span><strong class="counter">1 question</strong><span class="hint">Reply in Pebble or T3</span><span class="shortcuts">Photo　Clip<br>Tools　Talk</span>')
    : `<span class="timer">00:08</span><div class="wave">${bars}</div><span class="stamp">${pick("口述已转写","Transcribed")}</span>`;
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
    <em>${stage === 3 ? pick("等你在现场核对","Ready to check") : passed ? pick("已核对本次范围","Verified") : pick("仍有问题 · 待跟进","Needs follow-up")}</em></div>`;
}

const primary = (action, label) =>
  `<button class="primary" data-action="${action}">${label}${icon("arrow")}</button>`;
const plain = (action, label, sym) =>
  `<button class="plain" data-action="${action}">${icon(sym)}${label}</button>`;
const option = (action, label) =>
  `<button class="option" data-action="${action}">${label}${icon("arrow")}</button>`;

function display(focus = false) {
  const c = cases[scenario], choice = c.choices[path];
  const line = (name, text) => `<p><strong>${name}</strong>${text}</p>`;
  let device, phase, heading, copy, actions;
  if (stage === 0) {
    phase = "Toki · " + c.place;
    heading = pick("先把现场说清楚。","Tell Toki what happened.");
    device = handset();
    copy = `<blockquote>“${c.voice}”</blockquote><p>${pick(
      "你在 Toki 上预览并发送了这条口述。Mac 已转成文字，现在可以从 Pebble 选取它。",
      "You reviewed the voice note on Toki. Your Mac transcribed it. Now pick it up in Pebble."
    )}</p>`;
    actions = primary("import",pick("导入 Pebble 草稿","Draft in Pebble"));
  } else if (stage === 1) {
    phase = pick("T3 Pebble · 检查草稿","T3 Pebble · Review");
    heading = pick("把验收标准也写进去。","How will you know it’s done?");
    device = pebble(pick("核对项目","Project"),c.title,c.project,pick("草稿待确认","Draft"));
    copy = line(pick("项目","Project"),c.project) + line(pick("目标","Goal"),c.task)
      + line(pick("验收","Check"),c.check) + `<p>${pick(
        "示例已补全验收标准。实际导入只包含转写和回复要求。",
        "This example includes a check. In a real brief, add your own after importing the note."
      )}</p>`;
    actions = primary("start",pick("确认并模拟创建","Start demo task")) + plain("copy",pick("复制草稿","Copy draft"),"copy");
  } else if (stage === 2) {
    phase = pick("T3 Pebble · 等你回答","T3 Pebble · Your turn");
    heading = c.question;
    device = `<div class="pair">${handset(true)}${pebble(pick("等你回答","Your turn"),c.title,pick("查看问题","Open"),pick("自己回答","Reply"))}</div>`;
    copy = `<p>${c.why}</p><p>${pick(
      "Toki 亮屏提示「1 个问题」。在 Pebble 模拟回复后，提醒会自动消失。",
      "Toki lights up with “1 question.” Answer here to clear the alert."
    )}</p>`;
    actions = c.choices.map((o,i) => option("path" + i, o.label)).join("");
  } else if (stage === 3) {
    phase = pick("T3 · 示例结果","T3 · Sample results");
    heading = pick("电脑做完了，现场呢？","Does it work in practice?");
    device = report(c,choice);
    copy = line(pick("完成","Change"),choice.fix) + line(pick("依据","Evidence"),choice.proof)
      + line(pick("复核","Verify"),choice.field);
    actions = primary("pass",c.verdict[0]) + plain("fail",c.verdict[1],"restart");
  } else {
    phase = pick("现场复核 · ","Field check · ") + (passed ? pick("本次通过","Passed") : pick("继续跟进","Follow-up"));
    heading = passed ? pick("这一步，可以收尾了。","You’ve verified this change.") : pick("把没解决的部分带回去。","Tell the AI what’s left.");
    device = report(c,choice);
    copy = line(pick("核对范围","Scope"),choice.label) + line(pick("现场反馈","Outcome"),c.verdict[passed ? 0 : 1])
      + `<p>${passed ? pick(
        "把本次选择、验证依据和复核结果放进同一条记录。未覆盖的情况留待下一次验证。",
        "Save the decision, evidence and outcome together. Keep untested cases for another pass."
      ) : pick(
        "把现场反馈、已做的尝试和原始标准放进下一条任务，省去从头解释的时间。",
        "Carry the original goal, what you tried and the latest result into the follow-up task."
      )}</p>`;
    actions = primary("copy",passed ? pick("复制验收记录","Copy results") : pick("复制跟进任务","Copy follow-up")) + plain("again",pick("再试一次","Try again"),"restart");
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
  if (document.documentElement.lang === "en") {
    const lines = [
      "Demo · " + c.title, "Check · " + c.check, "Scope · " + choice.label,
      "Attempt · " + choice.fix, "Evidence · " + choice.proof, "Verify · " + choice.field,
      "Outcome · " + c.verdict[passed ? 0 : 1]
    ];
    if (!passed) lines.push("", "Reproduce the issue, explain what remains and propose another check. Keep the original limits.", "Original task · " + c.task);
    return lines.join("\n");
  }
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
    target.textContent = pick("已复制。请核对项目和内容后再使用。","Copied. Check the project and text before sharing.");
  } catch {
    target.textContent = pick("当前窗口无法自动复制，请复制下方已选中的文字。","Copy the selected text below. Automatic copying is unavailable.");
    const box = document.createElement("textarea");
    box.readOnly = true;
    box.value = text;
    box.rows = 5;
    box.setAttribute("aria-label",pick("可复制的全文","Text to copy"));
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
document.addEventListener("toki-language", () => {
  cases = pick(chineseCases, englishCases);
  display();
});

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
  function updatePreview() {
    const values = ["goal","test","limit"].map(key => form.elements[key]);
    for (const field of values) field.setCustomValidity("");
    preview.textContent = values.some(field => field.value.trim())
      ? readBrief()
      : pick("填写上面的目标和验收标准，就能在这里核对全文。","Enter your goal and how to verify it to see the full brief.");
    el("maker-status").replaceChildren();
  }
  updatePreview();
  document.addEventListener("toki-language", updatePreview);
  form.addEventListener("input", updatePreview);
  form.addEventListener("invalid", event => {
    if (event.target.validity.valueMissing)
      event.target.setCustomValidity(pick("请填写这一项。","Please fill in this field."));
  }, true);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const fields = form.elements;
    for (const key of ["goal","test"]) {
      if (!fields[key].value.trim()) {
        fields[key].setCustomValidity(pick("请填写这一项。","Please fill in this field."));
        fields[key].reportValidity();
        return;
      }
    }
    copyText(readBrief(), el("maker-status"));
  });
}
