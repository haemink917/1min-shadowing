/* 문장 비교 — 자모(초성·중성·종성) 단위
 *
 * 글자 통째로 비교하면 "빼"를 "때"로 말한 것과 아예 안 말한 것이 똑같이 틀림이 돼요.
 * 그래서 글자를 초성/중성/종성으로 쪼개서 비교하고,
 *   - 점수: 맞은 자모 비율 (부분 점수)
 *   - 글자별 표시: 다 맞음(ok) / 일부만 맞음(partial) / 못 맞힘(miss)
 *   - 팁: "빼 → 때 · first consonant ㅃ → ㄸ" 처럼 무엇이 달랐는지
 * 를 돌려줘요. 브라우저(window.TextScore)와 Node(테스트) 둘 다에서 동작해요.
 */
(function (root) {
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
  const POS_NAME = ["first consonant", "vowel", "final consonant"];

  // 비교에 쓰는 글자만 남김 (한글·영문·숫자). 문장부호, 띄어쓰기, ㅋㅋ 같은 자모는 무시.
  const keep = (ch) => /[0-9a-zA-Z가-힣]/.test(ch);

  // 글자 하나 → [초성, 중성, 종성]. 한글이 아니면 그 글자 자체를 한 단위로.
  function jamo(ch) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) return [ch.toLowerCase()];
    return [CHO[Math.floor(c / 588)], JUNG[Math.floor((c % 588) / 28)], JONG[c % 28]];
  }

  // 두 글자가 얼마나 비슷한지: 자리별로 같은 자모 수 / 전체 자리 수
  function sim(a, b) {
    if (a.j.length !== b.j.length) return a.ch.toLowerCase() === b.ch.toLowerCase() ? 1 : 0;
    let same = 0;
    for (let k = 0; k < a.j.length; k++) if (a.j[k] === b.j[k]) same++;
    return same / a.j.length;
  }

  // 글자 단위 정렬 (Needleman–Wunsch). 대체 비용 = 1 - 비슷한 정도, 빠뜨림/추가 비용 = 1
  function alignSyllables(A, B) {
    const n = A.length, m = B.length;
    const D = Array.from({ length: n + 1 }, (_, i) => new Float64Array(m + 1).fill(0).map((_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= m; j++)
        D[i][j] = Math.min(D[i - 1][j - 1] + (1 - sim(A[i - 1], B[j - 1])) * 1.2, D[i - 1][j] + 1, D[i][j - 1] + 1);
    const pairOf = new Array(n).fill(-1);
    let i = n, j = m;
    while (i > 0 && j > 0) {
      const diag = D[i - 1][j - 1] + (1 - sim(A[i - 1], B[j - 1])) * 1.2;
      if (Math.abs(D[i][j] - diag) < 1e-9) { pairOf[i - 1] = j - 1; i--; j--; }
      else if (Math.abs(D[i][j] - (D[i - 1][j] + 1)) < 1e-9) i--;
      else j--;
    }
    return pairOf;
  }

  const units = (text) => [...(text || "")].filter(keep).map((ch) => ({ ch, j: jamo(ch) }));

  function compare(target, heard) {
    const A = units(target), B = units(heard);
    if (!A.length) return { score: null, marks: [], tips: [] };
    if (!B.length) return { score: 0, marks: A.map(() => "miss"), tips: [], empty: true };

    const pairOf = alignSyllables(A, B);
    // 점수: 정렬된 글자끼리 맞은 자모 수 → F1 비슷하게 (말을 덧붙여도 감점)
    // 종성이 없는 글자의 빈 종성은 자모 개수에 넣지 않음
    const count = (u) => u.j.filter((x) => x !== "").length;
    let hit = 0;
    const marks = A.map((a, i) => {
      const k = pairOf[i];
      if (k < 0) return "miss";
      const b = B[k];
      if (a.j.length !== b.j.length) {
        if (a.ch.toLowerCase() === b.ch.toLowerCase()) { hit += count(a); return "ok"; }
        return "miss";
      }
      let same = 0;
      for (let p = 0; p < a.j.length; p++) if (a.j[p] === b.j[p] && a.j[p] !== "") same++;
      // 빈 종성끼리 같은 경우는 맞은 걸로 치되 개수엔 안 넣음
      const full = a.j.every((x, p) => x === b.j[p]);
      hit += same;
      return full ? "ok" : same > 0 ? "partial" : "miss";
    });
    const totA = A.reduce((s, u) => s + count(u), 0), totB = B.reduce((s, u) => s + count(u), 0);
    const score = Math.round((200 * hit) / (totA + totB));

    // 팁: 일부만 맞은 글자에서 무엇이 달랐는지 (최대 3개, 같은 차이는 한 번만)
    const tips = [], seen = new Set();
    A.forEach((a, i) => {
      if (marks[i] !== "partial" || tips.length >= 3) return;
      const b = B[pairOf[i]];
      const diffs = [];
      for (let p = 0; p < 3; p++) {
        if (a.j[p] === b.j[p]) continue;
        const from = a.j[p] || "(none)", to = b.j[p] || "(none)";
        diffs.push(`${POS_NAME[p]} ${from} → ${to}`);
      }
      const key = diffs.join("|");
      if (seen.has(key)) return;
      seen.add(key);
      tips.push({ target: a.ch, heard: b.ch, diffs });
    });
    const missing = marks.filter((x) => x === "miss").length;
    return { score, marks, tips, missing };
  }

  const api = { compare, jamo, keep };
  root.TextScore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
