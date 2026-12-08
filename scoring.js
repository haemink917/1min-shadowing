/* 억양(피치) 비교
 *
 * 1) pitchTrack: YIN 방식으로 10ms마다 목소리 높이(Hz)를 뽑음 (무성음·잡음은 null)
 * 2) semitoneContour: 말한 구간만 잘라 반음(semitone) 단위로 바꾸고, 그 사람 평균을 0으로 맞춤
 *    → 남녀·개인 목소리 높낮이 차이는 지우고 "오르내림 모양"만 남김
 * 3) compare: DTW로 말 빠르기·쉬는 위치 차이를 맞춘 뒤, 맞춰진 지점끼리 평균 몇 반음 차이 나는지 계산
 * 4) scoreFromDiff: 평균 차이(반음) → 0~100점 (calibration은 tools/calibrate_intonation.mjs 참고)
 *
 * 브라우저(window.Scoring)와 Node(테스트용) 둘 다에서 쓰도록 만듦.
 */
(function (root) {
  const FRAME = 0.01;      // pitchTrack 프레임 간격(초)
  const BLOCK = 3;         // 비교할 때 3프레임(30ms)씩 묶음
  const BAND = 0.15;       // DTW가 시간축을 얼마나 휘게 허용할지 (전체 길이 대비)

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
    const f = sr > 30000 ? 3 : sr > 20000 ? 2 : 1;
    const x = f > 1 ? downsample(samples, f) : samples;
    const rate = sr / f;
    const W = Math.round(rate * 0.04), hop = Math.round(rate * FRAME);
    const minLag = Math.floor(rate / 450), maxLag = Math.floor(rate / 70);
    let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
    const gate = peak * 0.08;
    const out = [];
    const d = new Float32Array(maxLag + 2);
    for (let start = 0; start + W + maxLag < x.length; start += hop) {
      let rms = 0; for (let i = 0; i < W; i++) rms += x[start + i] ** 2;
      rms = Math.sqrt(rms / W);
      if (rms < gate) { out.push(null); continue; }
      let run = 0, best = -1;
      for (let tau = 1; tau <= maxLag; tau++) {
        let s = 0;
        for (let i = 0; i < W; i++) { const t = x[start + i] - x[start + i + tau]; s += t * t; }
        run += s; d[tau] = run ? (s * tau) / run : 1;
        if (tau >= minLag && d[tau] < 0.2 && best < 0) best = tau;
        if (best > 0 && tau > best + 2) break;
      }
      if (best > 0) {
        while (best + 1 <= maxLag && d[best + 1] < d[best]) best++;
        // 포물선 보간으로 소수점 lag
        const a = d[best - 1] ?? d[best], b = d[best], c = d[best + 1] ?? d[best];
        const den = a - 2 * b + c;
        const shift = den ? (a - c) / (2 * den) : 0;
        out.push(rate / (best + Math.max(-0.5, Math.min(0.5, shift))));
      } else out.push(null);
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

  // 유성음 구간만 남겨 반음 단위, 평균 0으로. 짧은 무성 구간은 선형 보간, 긴 쉼(>250ms)은 잘라 붙임.
  function semitoneContour(hz) {
    const voicedIdx = hz.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    if (voicedIdx.length < 8) return null;
    const sorted = voicedIdx.map((i) => hz[i]).sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    // 옥타브 오검출(중앙값에서 ±8반음 넘게 튀는 값)은 버림
    const st = hz.map((v) => {
      if (!v) return null;
      const x = 12 * Math.log2(v / med);
      return Math.abs(x) > 8 ? null : x;
    });
    const out = [];
    let lastVal = null, gap = 0;
    for (let i = voicedIdx[0]; i <= voicedIdx[voicedIdx.length - 1]; i++) {
      if (st[i] == null) { gap++; continue; }
      if (lastVal != null && gap > 0 && gap <= 25) {
        for (let g = 1; g <= gap; g++) out.push(lastVal + ((st[i] - lastVal) * g) / (gap + 1));
      }
      gap = 0; out.push(st[i]); lastVal = st[i];
    }
    if (out.length < 8) return null;
    // BLOCK 프레임씩 평균
    const blocks = [];
    for (let i = 0; i + BLOCK <= out.length; i += BLOCK) {
      let s = 0; for (let k = 0; k < BLOCK; k++) s += out[i + k];
      blocks.push(s / BLOCK);
    }
    const mean = blocks.reduce((s, v) => s + v, 0) / blocks.length;
    return blocks.map((v) => v - mean);
  }

  // DTW (Sakoe-Chiba band). 반환: 평균 차이(반음), 경로
  function dtw(a, b) {
    const n = a.length, m = b.length;
    const band = Math.max(3, Math.ceil(BAND * Math.max(n, m)));
    const INF = 1e18;
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF));
    const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1)); // 경로 길이
    D[0][0] = 0;
    for (let i = 1; i <= n; i++) {
      const jc = Math.round((i * m) / n);
      const j0 = Math.max(1, jc - band), j1 = Math.min(m, jc + band);
      for (let j = j0; j <= j1; j++) {
        const cost = Math.abs(a[i - 1] - b[j - 1]);
        let best = D[i - 1][j - 1], len = L[i - 1][j - 1];
        if (D[i - 1][j] < best) { best = D[i - 1][j]; len = L[i - 1][j]; }
        if (D[i][j - 1] < best) { best = D[i][j - 1]; len = L[i][j - 1]; }
        D[i][j] = best + cost; L[i][j] = len + 1;
      }
    }
    if (D[n][m] >= INF) return null;
    // 경로 역추적
    const path = [];
    let i = n, j = m;
    while (i > 0 && j > 0) {
      path.push([i - 1, j - 1]);
      const c = [D[i - 1][j - 1], D[i - 1][j], D[i][j - 1]];
      const k = c.indexOf(Math.min(...c));
      if (k === 0) { i--; j--; } else if (k === 1) i--; else j--;
    }
    path.reverse();
    return { diff: D[n][m] / L[n][m], path };
  }

  // 평균 차이(반음) → 점수. 1.0반음 이하면 100, 3.5반음 이상이면 0, 사이는 선형.
  const GOOD = 1.0, BAD = 3.5;
  function scoreFromDiff(diff) {
    const s = 100 * (BAD - diff) / (BAD - GOOD);
    return Math.round(Math.max(0, Math.min(100, s)));
  }
  function label(score) {
    if (score >= 80) return "Very close";
    if (score >= 60) return "Close";
    if (score >= 40) return "Getting there";
    return "Keep practicing";
  }

  // native, mine: pitchTrack 결과(Hz 배열). 화면용으로 DTW에 맞춰 정렬한 내 곡선도 돌려줌.
  function compare(nativeHz, mineHz) {
    const a = semitoneContour(nativeHz), b = semitoneContour(mineHz);
    if (!a || !b) return { native: a, mine: b, score: null };
    const r = dtw(a, b);
    if (!r) return { native: a, mine: b, score: null };
    const aligned = new Array(a.length).fill(0), cnt = new Array(a.length).fill(0);
    for (const [i, j] of r.path) { aligned[i] += b[j]; cnt[i]++; }
    for (let i = 0; i < a.length; i++) aligned[i] = cnt[i] ? aligned[i] / cnt[i] : 0;
    const score = scoreFromDiff(r.diff);
    return { native: a, mine: aligned, diff: r.diff, score, label: label(score) };
  }

  const api = { pitchTrack, semitoneContour, dtw, compare, scoreFromDiff, label, GOOD, BAD };
  root.Scoring = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
