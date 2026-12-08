/* 1 min Korean (1분 한국어) · 숏폼 쉐도잉 프로토타입 (세로 피드 UI)
 *
 * 화면 구성
 *  - 세로 전체화면 피드. 아래로 스와이프하면 다음 영상 (CSS scroll-snap)
 *  - 영상은 숏폼처럼 계속 재생되고, 지금 나오는 문장이 자막으로 뜸
 *  - 오른쪽 버튼: 따라하기 / 반복 / 속도 / 번역 / 문장 목록
 *  - 문장 목록과 결과는 바텀시트로 뜸
 *
 * 쓰는 브라우저 API
 *  - HTMLVideoElement: 문장 구간 반복·속도 조절
 *  - IntersectionObserver: 지금 화면에 있는 영상만 재생
 *  - getUserMedia + MediaRecorder: 내 목소리 녹음
 *  - Web Speech API (SpeechRecognition, ko-KR): 내가 말한 문장 → 텍스트
 *  - Web Audio API (decodeAudioData): 원어민과 내 억양(피치) 추출
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const els = {
    feed: $("feed"), feedPos: $("feedPos"), splash: $("splash"), startBtn: $("startBtn"),
    recOverlay: $("recOverlay"), recStage: $("recStage"), recSentence: $("recSentence"),
    recStop: $("recStop"), recCancel: $("recCancel"),
    listSheet: $("listSheet"), sentenceList: $("sentenceList"),
    resultSheet: $("resultSheet"), resultTarget: $("resultTarget"),
    scoreText: $("scoreText"), diff: $("diff"), pitch: $("pitch"),
    playNative: $("playNative"), playMine: $("playMine"), playBoth: $("playBoth"),
    retryBtn: $("retryBtn"), nextSentBtn: $("nextSentBtn"), scrim: $("scrim"), toast: $("toast"),
  };

  const SPEEDS = [1, 0.75, 0.5];
  const state = {
    started: false,
    active: null,          // 지금 화면에 있는 릴
    loop: false, loopIdx: 0,
    speedIdx: 0,
    showEn: false, showNotes: false, // 번역·해설 표시 여부 (브라우저에 기억)
    mode: "watch",         // watch | listen | record | result
    listenDone: null,      // 원어민 한 번 듣기가 끝나면 호출
    native: new Map(),     // lessonId → AudioBuffer
    stream: null, rec: null,
    myBlobUrl: null, myBuffer: null,
  };

  /* ---------- 저장 (이 브라우저에만) ---------- */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const doneKey = (lid) => `1min:done:${lid}`;
  const doneSet = (lid) => new Set(store.get(doneKey(lid), []));
  // English·Notes 켜짐 상태를 기억해서 다음에 열어도 그대로
  const prefs = store.get("1min:prefs", {});
  state.showEn = !!prefs.showEn; state.showNotes = !!prefs.showNotes;
  const savePrefs = () => store.set("1min:prefs", { showEn: state.showEn, showNotes: state.showNotes });

  function toast(msg, ms = 2600) {
    els.toast.textContent = msg; els.toast.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (els.toast.hidden = true), ms);
  }
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  /* ---------- 아이콘 ---------- */
  const ICON = {
    mic: '<svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"/></svg>',
    loop: '<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7Zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4Z"/></svg>',
    notes: '<svg viewBox="0 0 24 24"><path d="M9 21h6v-1H9v1Zm3-19a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2Zm2.85 11.1-.85.6V16h-4v-2.3l-.85-.6A5 5 0 1 1 14.85 13.1Z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M4 6h2v2H4V6Zm4 0h12v2H8V6Zm-4 5h2v2H4v-2Zm4 0h12v2H8v-2Zm-4 5h2v2H4v-2Zm4 0h12v2H8v-2Z"/></svg>',
  };

  /* ---------- 피드 만들기 ---------- */
  const reels = [];
  function buildFeed() {
    window.LESSONS.forEach((lesson, i) => {
      const el = document.createElement("section");
      el.className = "reel";
      el.innerHTML = `
        <video playsinline loop preload="auto" poster="${lesson.poster}"></video>
        <div class="tapzone"></div>
        <div class="pause-ind">▶</div>
        <div class="caption empty">
          <span class="loop-badge">🔁 <span class="loop-n"></span></span>
          <p class="cap-ko"></p>
          <p class="cap-en"></p>
          <p class="cap-note"></p>
          <div class="cap-nav"><button data-nav="-1">‹ Prev</button><button data-nav="1">Next ›</button></div>
        </div>
        <aside class="rail">
          <button class="shadow" data-act="shadow"><span class="ic">${ICON.mic}</span><span class="lbl">Shadow</span></button>
          <button data-act="loop"><span class="ic">${ICON.loop}</span><span class="lbl">Loop</span></button>
          <button data-act="speed"><span class="ic"><span class="txt-ic">1×</span></span><span class="lbl">Speed</span></button>
          <button data-act="en"><span class="ic"><span class="txt-ic">EN</span></span><span class="lbl">English</span></button>
          <button data-act="notes"><span class="ic">${ICON.notes}</span><span class="lbl">Notes</span></button>
          <button data-act="list"><span class="ic">${ICON.list}</span><span class="lbl">Lines</span></button>
        </aside>
        <div class="info"><h2>${lesson.title}</h2><p>${lesson.subtitle} · ${lesson.level}</p>${lesson.source ? `<p class="src">Source: ${lesson.source}</p>` : ""}</div>
        <div class="segbar">${lesson.sentences.map(() => "<span></span>").join("")}</div>`;
      const r = {
        i, lesson, el,
        video: el.querySelector("video"),
        caption: el.querySelector(".caption"),
        ko: el.querySelector(".cap-ko"), en: el.querySelector(".cap-en"), note: el.querySelector(".cap-note"),
        loopN: el.querySelector(".loop-n"),
        segs: [...el.querySelectorAll(".segbar span")],
        btn: Object.fromEntries([...el.querySelectorAll(".rail button")].map((b) => [b.dataset.act, b])),
        shownIdx: -2,
      };
      el.querySelector(".tapzone").onclick = () => togglePlay();
      el.querySelector(".rail").onclick = (e) => {
        const b = e.target.closest("button"); if (b) onRail(b.dataset.act);
      };
      el.querySelector(".cap-nav").onclick = (e) => {
        const b = e.target.closest("button"); if (b) stepSentence(+b.dataset.nav);
      };
      r.ready = null; // 화면에 가까워지면 받기 시작 (ensureMedia)
      reels.push(r);
      els.feed.appendChild(el);
    });

    const end = document.createElement("section");
    end.className = "reel end";
    end.innerHTML = `<div class="end-inner">
        <span class="logo big"><b>1 min</b> Korean</span>
        <h2>That's all for today!</h2>
        <p class="end-stats"></p>
        <p>New clips are coming soon.<br>Got a minute? Tell us how it went.</p>
        <div class="end-actions">
          <button class="primary-btn" id="fbOpen">Share feedback</button>
          <button class="ghost-btn" id="backTop">Back to the first clip</button>
        </div></div>`;
    els.feed.appendChild(end);
    end.querySelector("#backTop").onclick = () => els.feed.scrollTo({ top: 0, behavior: "smooth" });
    end.querySelector("#fbOpen").onclick = openFeedback;
    els.endStats = end.querySelector(".end-stats");

    // 화면의 60% 이상 보이는 릴을 활성화
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const r = reels.find((x) => x.el === e.target);
        if (r) activate(r);
        else { // 마지막 카드
          deactivateAll();
          els.feedPos.textContent = "";
          updateEndStats();
          // 마지막 카드에 도착하면 피드백 창을 바로 띄움 (이번 방문에 처음 도착했을 때만)
          if (!autoFeedbackShown) {
            autoFeedbackShown = true;
            setTimeout(() => { if (!state.active) openFeedback(); }, 350);
          }
        }
      }
    }, { root: els.feed, threshold: 0.6 });
    reels.forEach((r) => io.observe(r.el));
    io.observe(end);
  }

  function deactivateAll() {
    cancelShadow(); closeSheets(true);
    for (const r of reels) { r.video.pause(); r.el.classList.remove("paused", "looping"); }
    state.active = null;
  }

  function activate(r) {
    if (state.active === r) return;
    deactivateAll();
    state.active = r;
    state.loop = false; state.loopIdx = 0;
    r.shownIdx = -2;
    r.video.currentTime = 0;
    r.video.playbackRate = SPEEDS[state.speedIdx];
    syncRail();
    paintDone();
    els.feedPos.textContent = `${r.i + 1} / ${reels.length}`;
    ensureMedia(r);
    if (reels[r.i + 1]) ensureMedia(reels[r.i + 1]); // 다음 영상 미리 받기
    r.ready.then(() => {
      if (state.active !== r) return;
      r.video.currentTime = 0;
      if (state.started) r.video.play().catch(() => r.el.classList.add("paused"));
    });
  }

  /* ---------- 재생 상태 갱신 (매 프레임) ---------- */
  // 반복·따라하기 재생 구간: 문장 시간에 앞뒤 여유를 줘서 말이 잘리지 않게 함.
  // 단, 이웃 문장 쪽으로 너무 넘어가지 않도록 제한.
  const PAD_START = 0.15, PAD_END = 0.25;
  function clipOf(sents, i) {
    const s = sents[i], prev = sents[i - 1], next = sents[i + 1];
    let a = s.start - PAD_START, b = s.end + PAD_END;
    if (prev) a = Math.max(a, Math.min(s.start, prev.end - 0.05));
    if (next) b = Math.min(b, Math.max(s.end, next.start + 0.05));
    return { a: Math.max(0, a), b };
  }

  function findIdx(sents, t) {
    for (let i = 0; i < sents.length; i++) if (t >= sents[i].start && t < sents[i].end) return i;
    return -1;
  }
  // 버튼을 눌렀을 때 대상이 될 문장: 반복 중이면 그 문장, 아니면 지금/방금 나온 문장
  function focusIdx() {
    const r = state.active; if (!r) return 0;
    if (state.loop) return state.loopIdx;
    const s = r.lesson.sentences, t = r.video.currentTime;
    const i = findIdx(s, t); if (i >= 0) return i;
    let last = 0; s.forEach((x, k) => { if (x.start <= t) last = k; });
    return last;
  }

  function tick() {
    const r = state.active;
    if (r) {
      const v = r.video, t = v.currentTime, sents = r.lesson.sentences;
      if (state.mode === "listen") {
        const c = clipOf(sents, state.loopIdx);
        if (t >= c.b || v.ended) { v.pause(); const f = state.listenDone; state.listenDone = null; f && f(); }
      } else if (state.loop && state.mode === "watch" && !v.paused) {
        const c = clipOf(sents, state.loopIdx);
        if (t >= c.b || t < c.a - 0.3) v.currentTime = c.a;
      }
      const idx = state.loop || state.mode !== "watch" ? state.loopIdx : findIdx(sents, t);
      if (idx !== r.shownIdx) showCaption(r, idx);
      r.segs.forEach((el, k) => {
        if (k !== idx) { el.classList.remove("cur"); return; }
        const s = sents[k];
        el.classList.add("cur");
        el.style.setProperty("--p", `${Math.max(0, Math.min(1, (t - s.start) / (s.end - s.start))) * 100}%`);
      });
    }
    requestAnimationFrame(tick);
  }

  function showCaption(r, idx) {
    r.shownIdx = idx;
    if (idx < 0) { r.caption.classList.add("empty"); return; }
    const s = r.lesson.sentences[idx];
    r.caption.classList.remove("empty");
    r.ko.textContent = s.ko; r.en.textContent = s.en; r.note.textContent = s.note || "";
    r.note.hidden = !s.note;
    r.loopN.textContent = `${idx + 1} / ${r.lesson.sentences.length}`;
  }

  function paintDone() {
    const r = state.active; if (!r) return;
    const done = doneSet(r.lesson.id);
    r.segs.forEach((el, k) => el.classList.toggle("done", done.has(k)));
  }

  function syncRail() {
    const r = state.active; if (!r) return;
    r.btn.loop.classList.toggle("on", state.loop);
    r.btn.speed.classList.toggle("on", state.speedIdx > 0);
    r.btn.speed.querySelector(".txt-ic").textContent = `${SPEEDS[state.speedIdx]}×`;
    r.btn.en.classList.toggle("on", state.showEn);
    r.btn.notes.classList.toggle("on", state.showNotes);
    r.el.classList.toggle("looping", state.loop);
    document.body.classList.toggle("show-en", state.showEn);
    document.body.classList.toggle("show-notes", state.showNotes);
  }

  /* ---------- 조작 ---------- */
  function togglePlay() {
    const r = state.active; if (!r || state.mode !== "watch") return;
    if (r.video.paused) { r.video.play().catch(() => {}); r.el.classList.remove("paused"); }
    else { r.video.pause(); r.el.classList.add("paused"); }
  }
  function play() {
    const r = state.active; if (!r) return;
    r.video.play().then(() => r.el.classList.remove("paused")).catch(() => r.el.classList.add("paused"));
  }

  function setLoop(on, idx = focusIdx()) {
    const r = state.active; if (!r) return;
    state.loop = on; state.loopIdx = idx;
    if (on) r.video.currentTime = clipOf(r.lesson.sentences, idx).a;
    r.shownIdx = -2; syncRail();
  }
  function stepSentence(d) {
    const r = state.active; if (!r) return;
    const n = r.lesson.sentences.length;
    setLoop(true, Math.max(0, Math.min(n - 1, state.loopIdx + d)));
    play();
  }

  function onRail(act) {
    const r = state.active; if (!r || state.mode !== "watch") return;
    if (act === "shadow") startShadow(focusIdx());
    if (act === "loop") { setLoop(!state.loop); play(); toast(state.loop ? "Looping this sentence" : "Playing the whole clip", 1400); }
    if (act === "speed") {
      state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
      r.video.playbackRate = SPEEDS[state.speedIdx]; syncRail();
    }
    if (act === "en") { state.showEn = !state.showEn; savePrefs(); syncRail(); }
    if (act === "notes") { state.showNotes = !state.showNotes; savePrefs(); syncRail(); }
    if (act === "list") openList();
  }

  /* ---------- 바텀시트 ---------- */
  function openSheet(sheet) {
    closeSheets(true);
    sheet.hidden = false; els.scrim.hidden = false;
  }
  function closeSheets(silent) {
    const wasResult = !els.resultSheet.hidden;
    els.listSheet.hidden = true; els.resultSheet.hidden = true; els.feedbackSheet.hidden = true; els.scrim.hidden = true;
    stopAudio();
    if (wasResult && state.mode === "result") state.mode = "watch";
    if (!silent && state.mode === "watch") play();
  }
  els.scrim.onclick = () => closeSheets();

  /* ---------- 피드백 (마지막 카드) ---------- */
  els.feedbackSheet = $("feedbackSheet");
  const fbForm = $("feedbackForm"), fbThanks = $("fbThanks"), fbError = $("fbError");
  let autoFeedbackShown = false;
  function passedCount() {
    let passed = 0, total = 0;
    for (const l of window.LESSONS) { passed += doneSet(l.id).size; total += l.sentences.length; }
    return { passed, total };
  }
  function updateEndStats() {
    const { passed, total } = passedCount();
    els.endStats.innerHTML = passed ? `You passed <b>${passed}</b> of ${total} sentences 🎉` : "";
  }
  function openFeedback() {
    const sel = $("fbFavorite");
    if (sel.options.length === 1) {
      for (const l of window.LESSONS) sel.add(new Option(`${l.title} — ${l.subtitle}`, l.id));
    }
    // 여러 번 보낼 수 있음. 보낸 직후가 아니면 항상 빈 설문을 보여줌
    fbForm.hidden = false; fbThanks.hidden = true; fbError.hidden = true;
    openSheet(els.feedbackSheet);
  }
  $("fbAgain").onclick = () => { fbThanks.hidden = true; fbForm.hidden = false; };
  fbForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { passed, total } = passedCount();
    fbForm.elements.passed.value = `${passed}/${total}`;
    fbForm.elements.device.value = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? "mobile" : "desktop";
    const btn = fbForm.querySelector(".fb-submit");
    btn.disabled = true; btn.textContent = "Sending…"; fbError.hidden = true;
    try {
      // 서버 함수가 IP를 붙여서 Netlify Forms로 넘겨줌
      const res = await fetch("api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(fbForm)).toString(),
      });
      if (!res.ok) throw new Error(res.status);
      autoFeedbackShown = true;
      fbForm.reset();
      fbForm.hidden = true; fbThanks.hidden = false;
    } catch (err) {
      fbError.textContent = "Couldn't send your feedback. Please try again in a moment.";
      fbError.hidden = false;
    } finally {
      btn.disabled = false; btn.textContent = "Send feedback";
    }
  });
  document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => closeSheets()));

  function openList() {
    const r = state.active;
    const done = doneSet(r.lesson.id), cur = focusIdx();
    els.sentenceList.innerHTML = "";
    r.lesson.sentences.forEach((s, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<button class="${i === cur ? "cur" : ""}"><span class="t">${fmt(s.start)}</span>
        <span class="s">${s.ko}</span>${done.has(i) ? '<span class="badge">✓</span>' : ""}</button>`;
      li.querySelector("button").onclick = () => { setLoop(true, i); closeSheets(); };
      els.sentenceList.appendChild(li);
    });
    openSheet(els.listSheet);
    els.sentenceList.querySelector(".cur")?.scrollIntoView({ block: "center" });
  }

  /* ---------- 원어민 오디오 (Web Audio) ---------- */
  let audioCtx;
  const ctx = () => (audioCtx ||= new (window.AudioContext || window.webkitAudioContext)());
  // 영상 파일을 통째로 받아서 (1) blob URL로 재생하고 (2) 소리를 디코딩해 둠.
  // blob URL은 어떤 서버에서든 원하는 시점으로 이동(seek)이 되고,
  // 원어민 억양 분석에도 같은 파일을 재사용해요.
  function ensureMedia(r) { return (r.ready ||= prepareMedia(r)); }
  async function prepareMedia(r) {
    const lesson = r.lesson;
    try {
      const res = await fetch(lesson.video);
      if (!res.ok) throw new Error(res.status);
      const buf = await res.arrayBuffer();
      r.video.src = URL.createObjectURL(new Blob([buf], { type: "video/mp4" }));
      ctx().decodeAudioData(buf.slice(0))
        .then((ab) => state.native.set(lesson.id, ab))
        .catch((e) => console.warn("원어민 오디오 디코딩 실패", e));
    } catch (e) {
      console.warn("영상 미리 받기 실패, 직접 재생으로 전환 (file://로 열었을 수 있어요)", e);
      r.video.src = lesson.video;
    }
  }
  function sliceMono(buffer, start, end) {
    const sr = buffer.sampleRate;
    const a = Math.max(0, Math.floor(start * sr)), b = Math.min(buffer.length, Math.floor(end * sr));
    const out = new Float32Array(Math.max(0, b - a));
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const ch = buffer.getChannelData(c);
      for (let i = a; i < b; i++) out[i - a] += ch[i] / buffer.numberOfChannels;
    }
    return out;
  }

  /* ---------- 따라 말하기: 듣기 → 녹음 → 결과 ---------- */
  // 받아쓰기는 서버(/api/transcribe → OpenAI)가 주로 맡아요.
  // 브라우저 내장 음성 인식은 데스크톱에서만 예비로 같이 돌려요:
  // 안드로이드 Chrome은 녹음과 음성 인식이 동시에 마이크를 못 써서, 같이 켜면 인식 결과가 비어 버려요.
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const IS_ANDROID = /Android/i.test(navigator.userAgent);
  const USE_BROWSER_SR = !!SR && !IS_ANDROID;
  let serverSTT = true; // 서버가 없다고 확인되면(로컬 실행 등) false로 바꿔서 다시 안 부름
  let sttError = "";     // 마지막 받아쓰기 실패 이유 (화면에 작게 표시)

  async function transcribe(blob, vocab) {
    if (!serverSTT) return null;
    sttError = "";
    try {
      const res = await fetch("api/transcribe", {
        method: "POST",
        headers: {
          "content-type": blob.type || "audio/webm",
          // 받아쓰기 힌트 (헤더는 영문만 되니까 인코딩해서 보냄)
          ...(vocab && vocab.length ? { "x-hint": encodeURIComponent(vocab.join(", ")) } : {}),
        },
        body: blob,
        signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined,
      });
      if (!res.ok) {
        let info = {};
        try { info = await res.json(); } catch {}
        sttError = [res.status, info.error, info.code].filter(Boolean).join(" · ");
        if (res.status === 404 || res.status === 405 || res.status === 501) serverSTT = false;
        return null;
      }
      const data = await res.json();
      return typeof data.text === "string" ? data.text : null;
    } catch (e) {
      console.warn("transcribe failed", e);
      sttError = e.name === "TimeoutError" ? "timeout" : "network";
      return null;
    }
  }

  async function getStream() {
    if (state.stream && state.stream.active) return state.stream;
    state.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    return state.stream;
  }

  function playOnce(idx) {
    const r = state.active, s = r.lesson.sentences[idx];
    state.loopIdx = idx;
    r.video.currentTime = clipOf(r.lesson.sentences, idx).a;
    r.video.playbackRate = SPEEDS[state.speedIdx];
    return new Promise((resolve) => {
      state.listenDone = () => resolve(true);
      r.video.play().then(() => r.el.classList.remove("paused")).catch(() => { state.listenDone = null; resolve(false); });
    });
  }

  async function startShadow(idx) {
    const r = state.active; if (!r) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return toast("Recording isn't supported in this browser. Please use the latest Chrome or Safari.");
    }
    const s = r.lesson.sentences[idx];
    r.video.pause();
    let stream;
    try { stream = await getStream(); }
    catch { return toast("Microphone access is needed. Check the site permissions next to the address bar."); }
    ctx().resume?.();

    // 이 문장을 반복 대상으로 고정
    state.loop = true; state.loopIdx = idx; r.shownIdx = -2; syncRail();

    // 1) 원어민 문장 한 번 듣기
    state.mode = "listen";
    els.recSentence.textContent = s.ko;
    els.recStage.textContent = "Listen first 👂";
    els.recOverlay.classList.remove("recording");
    els.recOverlay.hidden = false;
    const ok = await playOnce(idx);
    if (!ok || state.mode !== "listen") return;

    // 2) 녹음 + 음성 인식
    state.mode = "record";
    els.recStage.textContent = "Your turn — say it 🎙";
    els.recOverlay.classList.add("recording");

    const chunks = [];
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const sess = { rec, heard: "", recogDone: !USE_BROWSER_SR, recog: null, cancelled: false, idx };
    state.rec = sess;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => finishRecording(sess, new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    rec.start();

    if (USE_BROWSER_SR) {
      const rg = new SR();
      rg.lang = "ko-KR"; rg.interimResults = false; rg.continuous = true; rg.maxAlternatives = 1;
      rg.onresult = (e) => { sess.heard = [...e.results].map((x) => x[0].transcript).join(" ").trim(); };
      rg.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") console.warn("recognition", e.error); };
      rg.onend = () => { sess.recogDone = true; };
      try { rg.start(); sess.recog = rg; } catch { sess.recogDone = true; }
    }
    // 문장 길이에 맞춰 자동 종료 (원어민 길이 × 1.8 + 1.5초)
    const limit = ((s.end - s.start) / SPEEDS[state.speedIdx]) * 1.8 + 1.5;
    sess.timer = setTimeout(stopRecording, limit * 1000);
  }

  function stopRecording() {
    const sess = state.rec;
    if (!sess || sess.rec.state === "inactive") return;
    clearTimeout(sess.timer);
    try { sess.recog?.stop(); } catch {}
    sess.rec.stop();
    els.recStage.textContent = "Checking…";
    els.recOverlay.classList.remove("recording");
  }

  function cancelShadow() {
    const sess = state.rec;
    if (sess) {
      sess.cancelled = true; clearTimeout(sess.timer);
      try { sess.recog?.abort(); } catch {}
      if (sess.rec.state !== "inactive") sess.rec.stop();
      state.rec = null;
    }
    if (state.mode === "listen" && state.listenDone) { const f = state.listenDone; state.listenDone = null; state.mode = "watch"; f(); }
    if (state.mode === "listen" || state.mode === "record") state.mode = "watch";
    els.recOverlay.hidden = true;
    els.recOverlay.classList.remove("recording");
  }

  async function finishRecording(sess, blob) {
    if (sess.cancelled) return;
    const serverText = transcribe(blob, state.active?.lesson.vocab); // 서버 받아쓰기와 예비 인식 마무리를 동시에 기다림
    for (let i = 0; i < 25 && !sess.recogDone; i++) await new Promise((r) => setTimeout(r, 100));
    const fromServer = await serverText;
    if (sess.cancelled) return;
    // 서버 결과 우선, 없으면 브라우저 인식 결과, 둘 다 없으면 null(인식 불가)
    const heard = fromServer != null ? fromServer : (USE_BROWSER_SR ? sess.heard : null);
    if (state.myBlobUrl) URL.revokeObjectURL(state.myBlobUrl);
    state.myBlobUrl = URL.createObjectURL(blob);
    state.myBuffer = null;
    try { state.myBuffer = await ctx().decodeAudioData(await blob.arrayBuffer()); } catch (e) { console.warn(e); }
    state.rec = null;
    els.recOverlay.hidden = true;
    state.mode = "result";
    showResult(sess.idx, heard);
  }

  /* ---------- 결과: 문장 비교 (자모 단위, textscore.js) ---------- */
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function renderDiff(target, heard) {
    if (heard == null) {
      els.diff.innerHTML = `<span class="muted">Speech recognition isn't available right now. You can still compare by listening below.</span>`
        + (sttError ? `<small class="heard">(${esc(sttError)})</small>` : "");
      return null;
    }
    const r = window.TextScore.compare(target, heard);
    if (r.empty) { els.diff.innerHTML = `<span class="muted">We couldn't quite hear you. Try again a little louder?</span>`; return 0; }
    // 원문(띄어쓰기·문장부호 포함)을 보여주면서 글자마다 맞음/일부/틀림 표시
    let k = 0, html = "";
    for (const ch of target) {
      if (window.TextScore.keep(ch)) { html += `<span class="${r.marks[k]}">${esc(ch)}</span>`; k++; }
      else html += esc(ch);
    }
    html += `<small class="heard">We heard: “${esc(heard)}”</small>`;
    // 무엇이 달랐는지 (점수가 너무 낮으면 다른 문장을 말한 것이라 팁이 의미 없음)
    if (r.score >= 40 && r.tips.length) {
      html += `<ul class="tips">` + r.tips.map((t) =>
        `<li><b>${esc(t.target)}</b> sounded like <b>${esc(t.heard)}</b> <span>${esc(t.diffs.join(" · "))}</span></li>`).join("") + `</ul>`;
    }
    els.diff.innerHTML = html;
    return r.score;
  }

  /* ---------- 결과: 억양(피치) 비교 — scoring.js ---------- */
  const { pitchTrack } = window.Scoring;

  function drawPitch(native, mine, message) {
    const c = els.pitch, g = c.getContext("2d");
    const W = c.width, H = c.height, pad = 14;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "#33333a"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(pad, H / 2); g.lineTo(W - pad, H / 2); g.stroke();
    const all = [...(native || []), ...(mine || [])];
    const lim = Math.max(4, ...all.map(Math.abs));
    const line = (arr, color) => {
      if (!arr) return;
      g.strokeStyle = color; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      arr.forEach((v, i) => {
        const x = pad + (i / (arr.length - 1)) * (W - 2 * pad);
        const y = H / 2 - (v / lim) * (H / 2 - pad);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.stroke();
    };
    line(native, "#3ec7b6"); line(mine, "#ff3b5c");
    g.fillStyle = "#a3a3ad"; g.font = "20px sans-serif";
    if (message) g.fillText(message, pad, 30);
  }

  function showResult(idx, heard) {
    const r = state.active; if (!r) return;
    const s = r.lesson.sentences[idx];
    els.resultTarget.textContent = s.ko;
    const textScore = renderDiff(s.ko, heard);
    els.scoreText.textContent = textScore == null ? "–" : `${textScore}%`;

    // 억양: 숫자 점수 없이, 말 빠르기를 맞춘(DTW) 두 곡선을 겹쳐서 보여줌.
    // 배경음악 등으로 원어민 피치를 믿을 수 없는 문장(pitch: false)은 곡선도 숨김.
    const nb = state.native.get(r.lesson.id);
    if (s.pitch === false) {
      drawPitch(null, null, "Not available for this line (background music in the clip)");
    } else if (!nb) {
      drawPitch(null, null, "Still loading the native audio…");
    } else {
      const nat = pitchTrack(sliceMono(nb, s.start, s.end), nb.sampleRate);
      const mine = state.myBuffer ? pitchTrack(sliceMono(state.myBuffer, 0, state.myBuffer.duration), state.myBuffer.sampleRate) : null;
      const cmp = mine ? window.Scoring.compare(nat, mine) : { native: window.Scoring.semitoneContour(nat), mine: null };
      if (!cmp.native) drawPitch(null, null, "Couldn't read the native pitch for this line");
      else if (!cmp.mine) drawPitch(cmp.native, null, "Couldn't find your voice in the recording");
      else drawPitch(cmp.native, cmp.mine);
    }

    if (textScore != null && textScore >= 80) {
      const done = doneSet(r.lesson.id); done.add(idx);
      store.set(doneKey(r.lesson.id), [...done]); paintDone();
    }
    els.nextSentBtn.hidden = idx >= r.lesson.sentences.length - 1;
    openSheet(els.resultSheet);
  }

  /* ---------- 들어보기 ---------- */
  let myAudio = null;
  function stopAudio() { if (myAudio) { myAudio.pause(); myAudio = null; } }
  function playMine() {
    return new Promise((resolve) => {
      if (!state.myBlobUrl) return resolve();
      stopAudio();
      myAudio = new Audio(state.myBlobUrl);
      myAudio.onended = () => resolve();
      myAudio.play().catch(() => resolve());
    });
  }
  // 결과 화면에서 원어민 문장 한 번 재생
  function playNativeOnce() {
    const r = state.active; if (!r) return Promise.resolve();
    const prev = state.mode; state.mode = "listen";
    return playOnce(state.loopIdx).then(() => { if (state.mode === "listen") state.mode = prev; });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  els.playNative.onclick = () => { stopAudio(); playNativeOnce(); };
  els.playMine.onclick = () => { state.active?.video.pause(); playMine(); };
  els.playBoth.onclick = async () => {
    stopAudio();
    for (let k = 0; k < 2; k++) { await playNativeOnce(); await wait(300); await playMine(); await wait(300); }
  };
  els.retryBtn.onclick = () => { const i = state.loopIdx; closeSheets(true); state.mode = "watch"; startShadow(i); };
  els.nextSentBtn.onclick = () => { closeSheets(true); state.mode = "watch"; stepSentence(1); };

  els.recStop.onclick = () => { if (state.mode === "record") stopRecording(); };
  els.recCancel.onclick = () => { cancelShadow(); play(); };

  /* ---------- 시작 ---------- */
  els.startBtn.onclick = () => {
    state.started = true;
    els.splash.hidden = true;
    ctx().resume?.();
    if (state.active) play();
  };

  document.addEventListener("keydown", (e) => {
    if (!state.started) return;
    // 입력칸(피드백 의견 등)에서 타이핑 중이면 단축키를 쓰지 않음 — 스페이스·글자가 그대로 입력되도록
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
      if (e.key === "Escape") { t.blur(); closeSheets(); }
      return;
    }
    const h = els.feed.clientHeight;
    if (e.code === "ArrowDown") { e.preventDefault(); els.feed.scrollBy({ top: h, behavior: "smooth" }); }
    if (e.code === "ArrowUp") { e.preventDefault(); els.feed.scrollBy({ top: -h, behavior: "smooth" }); }
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    if (e.key === "r") onRail("shadow");
    if (e.key === "l") onRail("loop");
    if (e.key === "e") onRail("en");
    if (e.key === "n") onRail("notes");
    if (e.key === "Escape") { if (state.mode === "listen" || state.mode === "record") { cancelShadow(); play(); } else closeSheets(); }
  });

  // 디버그·테스트용
  window.__shadow = { sliceMono, state, reels, transcribe };

  buildFeed();
  requestAnimationFrame(tick);
})();
