/* 1분 한국어 · 숏폼 쉐도잉 프로토타입
 * 쓰는 브라우저 API
 *  - HTMLVideoElement: 문장 구간 재생·반복·속도 조절
 *  - MediaDevices.getUserMedia + MediaRecorder: 내 목소리 녹음
 *  - Web Speech API (SpeechRecognition, ko-KR): 내가 말한 문장 → 텍스트
 *  - Web Audio API (decodeAudioData): 원어민 음성과 내 녹음의 억양(피치) 추출
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const els = {
    home: $("home"), practice: $("practice"), backBtn: $("backBtn"),
    lessonList: $("lessonList"), video: $("video"), progress: $("progress"),
    counter: $("counter"), ko: $("ko"), en: $("en"), note: $("note"), toggleEn: $("toggleEn"),
    prevBtn: $("prevBtn"), playBtn: $("playBtn"), nextBtn: $("nextBtn"),
    loopBtn: $("loopBtn"), speedBtn: $("speedBtn"),
    recBtn: $("recBtn"), recLabel: $("recLabel"), recHint: $("recHint"),
    result: $("result"), scoreText: $("scoreText"), scorePitch: $("scorePitch"),
    diff: $("diff"), pitch: $("pitch"),
    playNative: $("playNative"), playMine: $("playMine"), playBoth: $("playBoth"),
    sentenceList: $("sentenceList"), toast: $("toast"),
  };

  const SPEEDS = [1, 0.75, 0.5];
  const state = {
    lesson: null, idx: 0, loop: true, speedIdx: 0, showEn: false,
    playing: false, segToken: 0,
    nativeBuffer: null, nativeBufferFor: null,
    stream: null, rec: null, recState: "idle", // idle | listening | recording
    myBlobUrl: null, myBuffer: null,
  };

  /* ---------- 저장 (이 브라우저에만) ---------- */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const doneKey = (lid) => `1min:done:${lid}`;

  /* ---------- 공통 ---------- */
  function toast(msg, ms = 2600) {
    els.toast.textContent = msg; els.toast.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (els.toast.hidden = true), ms);
  }
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const cur = () => state.lesson.sentences[state.idx];

  /* ---------- 홈 ---------- */
  function renderHome() {
    els.lessonList.innerHTML = "";
    for (const l of window.LESSONS) {
      const done = store.get(doneKey(l.id), []).length;
      const li = document.createElement("li");
      li.innerHTML = `
        <button class="lesson">
          <img src="${l.poster}" alt="">
          <div>
            <h3>${l.title}</h3>
            <p>${l.subtitle}</p>
            <div class="meta">
              <span class="pill">${l.sentences.length}문장</span>
              <span class="pill">${l.level}</span>
              ${done ? `<span class="pill done">✓ ${done}/${l.sentences.length}</span>` : ""}
            </div>
          </div>
        </button>`;
      li.querySelector("button").onclick = () => openLesson(l);
      els.lessonList.appendChild(li);
    }
  }

  function showHome() {
    stopEverything();
    els.practice.hidden = true; els.home.hidden = false; els.backBtn.hidden = true;
    renderHome();
  }

  /* ---------- 레슨 ---------- */
  function openLesson(lesson) {
    state.lesson = lesson; state.idx = 0;
    els.home.hidden = true; els.practice.hidden = false; els.backBtn.hidden = false;
    els.video.src = lesson.video; els.video.poster = lesson.poster;
    els.video.playbackRate = SPEEDS[state.speedIdx];
    els.progress.innerHTML = lesson.sentences.map(() => "<span></span>").join("");
    renderList();
    select(0, false);
    window.scrollTo(0, 0);
    loadNativeAudio(lesson); // 백그라운드로 원어민 음성 디코딩
  }

  function renderList() {
    const done = new Set(store.get(doneKey(state.lesson.id), []));
    els.sentenceList.innerHTML = "";
    state.lesson.sentences.forEach((s, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<button class="${i === state.idx ? "cur" : ""}">
        <span class="t">${fmt(s.start)}</span><span class="s">${s.ko}</span>
        ${done.has(i) ? '<span class="badge">✓</span>' : ""}</button>`;
      li.querySelector("button").onclick = () => { select(i, true); els.card.scrollIntoView?.({ behavior: "smooth" }); };
      els.sentenceList.appendChild(li);
    });
    [...els.progress.children].forEach((el, i) => {
      el.className = i === state.idx ? "cur" : done.has(i) ? "done" : "";
    });
  }
  els.card = $("card");

  function select(i, autoplay) {
    const n = state.lesson.sentences.length;
    state.idx = Math.max(0, Math.min(n - 1, i));
    const s = cur();
    els.counter.textContent = `${state.idx + 1} / ${n}`;
    els.ko.textContent = s.ko;
    els.en.textContent = s.en;
    els.en.classList.toggle("hidden", !state.showEn);
    els.note.textContent = s.note || "";
    els.result.hidden = true;
    stopEverything();
    renderList();
    els.video.currentTime = s.start;
    if (autoplay) playSegment({ loop: state.loop });
  }

  /* ---------- 구간 재생 ---------- */
  // 문장 하나를 재생. loop=false면 한 번 재생 후 멈추고 Promise가 끝남.
  function playSegment({ loop = false } = {}) {
    const s = cur();
    const token = ++state.segToken;
    const v = els.video;
    v.playbackRate = SPEEDS[state.speedIdx];
    v.currentTime = s.start;
    state.playing = true; els.playBtn.textContent = "❚❚";
    return new Promise((resolve) => {
      const tick = () => {
        if (token !== state.segToken) return resolve(false);
        if (v.currentTime >= s.end || v.ended) {
          if (loop) { v.currentTime = s.start; v.play().catch(() => {}); }
          else { v.pause(); markStopped(); return resolve(true); }
        }
        requestAnimationFrame(tick);
      };
      v.play().then(() => requestAnimationFrame(tick)).catch((e) => {
        markStopped(); toast("재생을 시작하지 못했어요: " + e.message); resolve(false);
      });
    });
  }
  function markStopped() { state.playing = false; els.playBtn.textContent = "▶"; }
  function stopPlayback() { state.segToken++; els.video.pause(); markStopped(); }
  function stopEverything() {
    stopPlayback();
    if (state.recState !== "idle") cancelRecording();
    stopAudio();
  }

  /* ---------- 원어민 오디오 (Web Audio) ---------- */
  let audioCtx;
  const ctx = () => (audioCtx ||= new (window.AudioContext || window.webkitAudioContext)());

  async function loadNativeAudio(lesson) {
    if (state.nativeBufferFor === lesson.id) return;
    state.nativeBuffer = null; state.nativeBufferFor = lesson.id;
    try {
      const buf = await (await fetch(lesson.video)).arrayBuffer();
      const decoded = await ctx().decodeAudioData(buf);
      if (state.nativeBufferFor === lesson.id) state.nativeBuffer = decoded;
    } catch (e) {
      console.warn("원어민 오디오 디코딩 실패 (file://로 열면 실패할 수 있어요)", e);
    }
  }
  function sliceMono(buffer, start, end) {
    const sr = buffer.sampleRate;
    const a = Math.max(0, Math.floor(start * sr)), b = Math.min(buffer.length, Math.floor(end * sr));
    const out = new Float32Array(b - a);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const ch = buffer.getChannelData(c);
      for (let i = a; i < b; i++) out[i - a] += ch[i] / buffer.numberOfChannels;
    }
    return out;
  }

  /* ---------- 녹음 + 음성 인식 ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  async function getStream() {
    if (state.stream && state.stream.active) return state.stream;
    state.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    return state.stream;
  }

  function setRecUI(mode) {
    state.recState = mode;
    els.recBtn.classList.toggle("listening", mode === "listening");
    els.recBtn.classList.toggle("recording", mode === "recording");
    els.recLabel.textContent =
      mode === "listening" ? "먼저 들어보세요…" : mode === "recording" ? "말하는 중 · 탭해서 끝내기" : "따라 말하기";
  }

  async function startShadowing() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return toast("이 브라우저에서는 녹음을 쓸 수 없어요. Chrome이나 Safari 최신 버전으로 열어 주세요.");
    }
    let stream;
    try { stream = await getStream(); }
    catch (e) { return toast("마이크 권한이 필요해요. 주소창 옆 권한 설정을 확인해 주세요."); }
    ctx().resume?.();

    // 1) 원어민 문장 한 번 듣기
    setRecUI("listening");
    const ok = await playSegment({ loop: false });
    if (!ok || state.recState !== "listening") return;

    // 2) 녹음 + 인식 시작
    setRecUI("recording");
    const s = cur();
    const chunks = [];
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const session = { rec, heard: "", recogDone: !SR, recog: null, cancelled: false };
    state.rec = session;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => finishRecording(session, new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    rec.start();

    if (SR) {
      const r = new SR();
      r.lang = "ko-KR"; r.interimResults = false; r.continuous = true; r.maxAlternatives = 1;
      r.onresult = (e) => {
        session.heard = [...e.results].map((x) => x[0].transcript).join(" ").trim();
      };
      r.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") console.warn("recognition", e.error); };
      r.onend = () => { session.recogDone = true; };
      try { r.start(); session.recog = r; } catch { session.recogDone = true; }
    }

    // 문장 길이에 맞춰 자동 종료 (원어민 길이 × 1.8 + 1.5초)
    const limit = ((s.end - s.start) / SPEEDS[state.speedIdx]) * 1.8 + 1.5;
    session.timer = setTimeout(() => stopRecording(), limit * 1000);
  }

  function stopRecording() {
    const sess = state.rec;
    if (!sess || sess.rec.state === "inactive") return;
    clearTimeout(sess.timer);
    try { sess.recog?.stop(); } catch {}
    sess.rec.stop();
    setRecUI("idle");
  }
  function cancelRecording() {
    const sess = state.rec;
    if (sess) {
      sess.cancelled = true; clearTimeout(sess.timer);
      try { sess.recog?.abort(); } catch {}
      if (sess.rec.state !== "inactive") sess.rec.stop();
    }
    state.rec = null;
    setRecUI("idle");
  }

  async function finishRecording(sess, blob) {
    if (sess.cancelled) return;
    // 음성 인식 결과가 늦게 오는 경우를 조금 기다림
    for (let i = 0; i < 25 && !sess.recogDone; i++) await new Promise((r) => setTimeout(r, 100));
    if (state.myBlobUrl) URL.revokeObjectURL(state.myBlobUrl);
    state.myBlobUrl = URL.createObjectURL(blob);
    state.myBuffer = null;
    try { state.myBuffer = await ctx().decodeAudioData(await blob.arrayBuffer()); } catch (e) { console.warn(e); }
    showResult(sess.heard);
  }

  /* ---------- 결과: 문장 비교 ---------- */
  const norm = (t) => (t || "").replace(/[^0-9a-zA-Z가-힣]/g, "");

  function lcsMarks(a, b) {
    // a(정답)의 각 글자가 b(인식)와 LCS로 맞았는지
    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const hit = new Array(n).fill(false);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { hit[i] = true; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return { hit, len: dp[0][0] };
  }

  function renderDiff(target, heard) {
    const a = norm(target), b = norm(heard);
    if (!SR) { els.diff.innerHTML = `<span class="muted">이 브라우저는 음성 인식을 지원하지 않아요 (Chrome 권장)</span>`; return null; }
    if (!b) { els.diff.innerHTML = `<span class="muted">잘 안 들렸어요. 조금 더 크게 다시 해볼까요?</span>`; return 0; }
    const { hit, len } = lcsMarks(a, b);
    // 원문(띄어쓰기·문장부호 포함)을 그대로 보여주면서 글자마다 맞음/틀림 표시
    let k = 0, html = "";
    for (const ch of target) {
      if (norm(ch)) { html += `<span class="${hit[k] ? "ok" : "miss"}">${ch}</span>`; k++; }
      else html += ch;
    }
    html += `<br><small class="muted heard">들린 문장: “${heard}”</small>`;
    els.diff.innerHTML = html;
    return Math.round((2 * len / (a.length + b.length)) * 100);
  }

  /* ---------- 결과: 억양(피치) 비교 ---------- */
  function downsample(x, factor) {
    const out = new Float32Array(Math.floor(x.length / factor));
    for (let i = 0; i < out.length; i++) {
      let s = 0; for (let k = 0; k < factor; k++) s += x[i * factor + k];
      out[i] = s / factor;
    }
    return out;
  }
  // YIN 방식의 간단한 피치 추적 → Hz 배열 (무성음은 null)
  function pitchTrack(samples, sr) {
    const f = sr > 30000 ? 2 : 1;
    const x = f > 1 ? downsample(samples, f) : samples;
    const rate = sr / f;
    const W = 1024, hop = Math.round(rate * 0.01);
    const minLag = Math.floor(rate / 450), maxLag = Math.floor(rate / 70);
    let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
    const gate = peak * 0.08;
    const out = [];
    const d = new Float32Array(maxLag + 1);
    for (let start = 0; start + W + maxLag < x.length; start += hop) {
      let rms = 0; for (let i = 0; i < W; i++) rms += x[start + i] ** 2;
      rms = Math.sqrt(rms / W);
      if (rms < gate) { out.push(null); continue; }
      let run = 0, best = -1;
      for (let tau = 1; tau <= maxLag; tau++) {
        let s = 0;
        for (let i = 0; i < W; i++) { const t = x[start + i] - x[start + i + tau]; s += t * t; }
        run += s; d[tau] = run ? (s * tau) / run : 1;
        if (tau >= minLag && d[tau] < 0.25 && best < 0) best = tau;
        if (best > 0 && tau > best + 2) break;
      }
      if (best > 0) { while (best + 1 <= maxLag && d[best + 1] < d[best]) best++; out.push(rate / best); }
      else out.push(null);
    }
    return medianSmooth(out, 5);
  }
  function medianSmooth(arr, k) {
    const h = k >> 1;
    return arr.map((v, i) => {
      if (v == null) return null;
      const w = arr.slice(Math.max(0, i - h), i + h + 1).filter((x) => x != null).sort((a, b) => a - b);
      return w[w.length >> 1];
    });
  }
  // 말한 구간만 잘라 0~1 시간축, 화자 중앙값 기준 반음(semitone)으로 정규화 → 길이 N
  function contour(hz, N = 60) {
    const idx = hz.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    if (idx.length < 5) return null;
    const a = idx[0], b = idx[idx.length - 1];
    const vals = hz.slice(a, b + 1);
    const voiced = vals.filter(Boolean).sort((x, y) => x - y);
    const med = voiced[voiced.length >> 1];
    // 옥타브 오검출(±9반음 이상 튀는 값)은 버림
    const st = vals.map((v) => { if (!v) return null; const x = 12 * Math.log2(v / med); return Math.abs(x) > 9 ? null : x; });
    // 빈칸은 선형 보간
    let last = null;
    for (let i = 0; i < st.length; i++) {
      if (st[i] != null) {
        if (last != null && i - last > 1) for (let j = last + 1; j < i; j++) st[j] = st[last] + ((st[i] - st[last]) * (j - last)) / (i - last);
        last = i;
      }
    }
    return Array.from({ length: N }, (_, i) => {
      const p = (i / (N - 1)) * (st.length - 1), lo = Math.floor(p), hi = Math.min(st.length - 1, lo + 1);
      return (st[lo] ?? 0) + ((st[hi] ?? 0) - (st[lo] ?? 0)) * (p - lo);
    });
  }
  function similarity(a, b) {
    const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
    const r = da && db ? num / Math.sqrt(da * db) : 0;
    // 상관계수(-1~1)를 0~100으로. 대략적인 지표예요.
    return Math.round(Math.max(0, r) * 100);
  }
  function drawPitch(native, mine) {
    const c = els.pitch, g = c.getContext("2d");
    const W = c.width, H = c.height, pad = 14;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "#e6ddd0"; g.lineWidth = 1;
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
    line(native, "#2f6f6a"); line(mine, "#e2483d");
    g.fillStyle = "#7a7166"; g.font = "20px sans-serif";
    if (!native) g.fillText("원어민 억양을 아직 불러오는 중이에요", pad, 28);
    else if (!mine) g.fillText("내 녹음에서 목소리를 찾지 못했어요", pad, 28);
  }

  function showResult(heard) {
    const s = cur();
    els.result.hidden = false;
    const textScore = renderDiff(s.ko, heard);
    els.scoreText.textContent = textScore == null ? "–" : `${textScore}%`;

    let nativeC = null, myC = null;
    if (state.nativeBuffer) nativeC = contour(pitchTrack(sliceMono(state.nativeBuffer, s.start, s.end), state.nativeBuffer.sampleRate));
    if (state.myBuffer) myC = contour(pitchTrack(sliceMono(state.myBuffer, 0, state.myBuffer.duration), state.myBuffer.sampleRate));
    els.scorePitch.textContent = nativeC && myC ? `${similarity(nativeC, myC)}%` : "–";
    drawPitch(nativeC, myC);

    if (textScore != null && textScore >= 80) {
      const done = new Set(store.get(doneKey(state.lesson.id), []));
      done.add(state.idx); store.set(doneKey(state.lesson.id), [...done]);
      renderList();
    }
    els.result.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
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

  /* ---------- 이벤트 ---------- */
  els.backBtn.onclick = showHome;
  els.prevBtn.onclick = () => select(state.idx - 1, true);
  els.nextBtn.onclick = () => select(state.idx + 1, true);
  els.playBtn.onclick = () => {
    if (state.recState !== "idle") return;
    state.playing ? stopPlayback() : playSegment({ loop: state.loop });
  };
  els.loopBtn.onclick = () => {
    state.loop = !state.loop; els.loopBtn.classList.toggle("on", state.loop);
    if (state.playing) playSegment({ loop: state.loop });
  };
  els.speedBtn.onclick = () => {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    els.speedBtn.textContent = `${SPEEDS[state.speedIdx].toFixed(2).replace(/0$/, "")}×`;
    els.speedBtn.classList.toggle("on", state.speedIdx > 0);
    els.video.playbackRate = SPEEDS[state.speedIdx];
  };
  els.toggleEn.onclick = () => {
    state.showEn = !state.showEn;
    els.toggleEn.classList.toggle("on", state.showEn);
    els.en.classList.toggle("hidden", !state.showEn);
  };
  els.en.onclick = () => els.toggleEn.click();
  els.recBtn.onclick = () => {
    if (state.recState === "recording") stopRecording();
    else if (state.recState === "listening") cancelRecording(), stopPlayback();
    else { stopAudio(); startShadowing(); }
  };
  els.playNative.onclick = () => { stopAudio(); playSegment({ loop: false }); };
  els.playMine.onclick = () => { stopPlayback(); playMine(); };
  els.playBoth.onclick = async () => {
    stopAudio();
    for (let k = 0; k < 2; k++) {
      if (!(await playSegment({ loop: false }))) return;
      await new Promise((r) => setTimeout(r, 300));
      await playMine();
      await new Promise((r) => setTimeout(r, 300));
    }
  };
  document.addEventListener("keydown", (e) => {
    if (els.practice.hidden) return;
    if (e.code === "Space") { e.preventDefault(); els.playBtn.click(); }
    if (e.code === "ArrowRight") els.nextBtn.click();
    if (e.code === "ArrowLeft") els.prevBtn.click();
    if (e.key === "r") els.recBtn.click();
  });

  // 디버그·테스트용
  window.__shadow = { pitchTrack, contour, similarity, sliceMono, state };

  if (!SR) els.recHint.textContent += " (이 브라우저는 음성 인식이 안 돼서 녹음·억양 비교만 돼요. Chrome 권장)";
  renderHome();
})();
