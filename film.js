(() => {
  "use strict";
  const stage = document.getElementById("film");
  const player = document.getElementById("movie");
  const watch = document.getElementById("watch");
  const cover = stage.querySelector(".cover");
  const finish = stage.querySelector(".finish");
  const replay = finish.querySelector("button");
  const problem = stage.querySelector(".film-error");
  const {pick} = toki;

  // Keep the poster on screen until playback actually starts. The page makes
  // no video request on first load, even for a visitor following a film link.
  let version = 0;
  let resumeAt = 0;
  function language() {
    const source = pick("assets/toki-zh.mp4", "assets/toki-en.mp4");
    if (source === player.getAttribute("src")) return;
    const playing = !player.paused && !player.ended;
    const rate = player.playbackRate;
    const captions = Array.from(player.textTracks).some(track => track.mode === "showing");
    const started = playing || (cover.hidden && !player.ended && problem.hidden);
    const id = ++version;
    resumeAt = started ? player.currentTime || resumeAt : 0;
    player.src = source;
    if (!started) {
      player.preload = "none";
      player.controls = false;
      player.tabIndex = -1;
      cover.hidden = false;
      problem.hidden = finish.hidden = true;
      stage.classList.remove("pending");
      return;
    }
    player.onloadedmetadata = () => {
      if (version !== id) return;
      player.onloadedmetadata = null;
      if (resumeAt) player.currentTime = Math.min(resumeAt, player.duration);
      player.playbackRate = rate;
      resumeAt = 0;
    };
    player.preload = "metadata";
    player.load();
    if (captions) matchLanguage();
    if (playing) requestPlay();
  }

  function matchLanguage() {
    for (const track of player.textTracks) {
      track.mode = track.language === pick("zh", "en") ? "showing" : "disabled";
    }
  }

  function requestPlay() {
    const id = version;
    problem.hidden = true;
    finish.hidden = true;
    if (player.ended) player.currentTime = 0;
    if (player.error) player.load();
    const start = player.play();
    if (start) start.catch(error => {
      if (version !== id || error.name === "AbortError") return;
      // Keep the native controls accessible when a browser requires a second tap.
      cover.hidden = true;
      stage.classList.remove("pending");
      problem.hidden = error.name === "NotAllowedError";
    });
  }

  function play(event) {
    if (event.currentTarget === watch && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    event.preventDefault();
    stage.classList.add("pending");
    player.controls = true;
    player.tabIndex = 0;
    requestPlay();
    player.focus({preventScroll:true});
    stage.scrollIntoView({block:"center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  }

  watch.addEventListener("click", play);
  cover.addEventListener("click", play);
  replay.addEventListener("click", play);
  player.addEventListener("playing", () => {
    stage.classList.remove("pending");
    cover.hidden = true;
    finish.hidden = true;
    problem.hidden = true;
    player.tabIndex = 0;
  });
  player.addEventListener("error", () => {
    if (!player.error) return;
    stage.classList.remove("pending");
    cover.hidden = true;
    finish.hidden = true;
    problem.hidden = false;
  });
  player.addEventListener("ended", () => {
    finish.hidden = false;
    if (document.activeElement === player && !document.fullscreenElement) replay.focus({preventScroll:true});
  });
  player.addEventListener("seeking", () => { finish.hidden = true; });
  // Localizing the headings changes the hero height and can interrupt
  // the browser's initial smooth scroll to a shared link.
  const initialHash = location.hash;
  if (["#film", "#demo", "#origin"].includes(initialHash)) {
    window.addEventListener("pageshow", event => {
      if (event.persisted || performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
      requestAnimationFrame(() => {
        if (location.hash !== initialHash || window.scrollY !== 0) return;
        document.querySelector(initialHash)?.scrollIntoView({
          block: initialHash === "#film" ? "center" : "start",
          behavior: "instant"
        });
      });
    }, {once:true});
  }

  document.addEventListener("toki-language", language);
  player.controls = false;
  player.tabIndex = -1;
  language();
})();
