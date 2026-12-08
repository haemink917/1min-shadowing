// 원어민 억양 곡선을 믿을 수 있는 문장인지 검사 (node tools/calibrate_intonation.mjs [--write])
//
// 영상에 배경음악·효과음이 섞이면 피치 추출이 흔들려서 억양 곡선이 엉터리가 돼요.
// 그래서 문장마다 원어민 음성을 목소리 높이·빠르기만 살짝 바꾼 버전 4개와 비교해 봐요.
// 억양은 그대로니까 곡선이 거의 같아야 정상이고, 크게 달라지면 그 문장은 피치를 믿을 수 없다는 뜻이에요.
//   --write : 믿을 수 없는 문장에 data/lessons.js의 `pitch: false`를 붙이고, 믿을 수 있으면 뗌
// ffmpeg가 필요해요. 새 영상을 추가하면 한 번 돌려 주세요.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const S = require("../scoring.js");

const root = new URL("..", import.meta.url).pathname;
const LESSONS = root + "data/lessons.js";
const ctx = { window: {} };
vm.runInNewContext(readFileSync(LESSONS, "utf8"), ctx);
const lessons = ctx.window.LESSONS;
const SR = 16000;

function audio(video, start, end, filter) {
  const args = ["-v", "error", "-ss", String(start), "-t", String(end - start), "-i", root + video, "-ac", "1", "-ar", String(SR)];
  if (filter) args.push("-af", filter);
  args.push("-f", "f32le", "-");
  const buf = execFileSync("ffmpeg", args, { maxBuffer: 64 << 20 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}
const shift = (semi, tempo) => {
  const p = 2 ** (semi / 12);
  return `asetrate=${SR * p},aresample=${SR},atempo=${(tempo / p).toFixed(4)}`;
};
const VARIANTS = [shift(3, 0.85), shift(-3, 1.2), shift(2, 1.0) + ",highpass=f=200,lowpass=f=3400", shift(5, 0.9)];

const flags = {};
for (const l of lessons) {
  flags[l.id] = l.sentences.map((s) => {
    const nat = S.pitchTrack(audio(l.video, s.start, s.end), SR);
    const ds = VARIANTS.map((f) => S.compare(nat, S.pitchTrack(audio(l.video, s.start, s.end, f), SR)).diff)
      .filter((x) => x != null).sort((a, b) => a - b);
    // 4개 중 대부분 1반음 이내, 가장 나쁜 것도 2반음 이내여야 믿을 수 있음
    return ds.length >= 3 && ds[1] <= 1.0 && ds[ds.length - 1] <= 2.0;
  });
  console.log(l.id.padEnd(16), `${flags[l.id].filter(Boolean).length}/${l.sentences.length} reliable`);
}

if (process.argv.includes("--write")) {
  const lines = readFileSync(LESSONS, "utf8").split("\n");
  const ID = /^\s*id:\s*"([^"]+)"/, SENT = /^\s*\{\s*start:/;
  let cur = null, k = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(ID);
    if (m) { cur = m[1]; k = 0; continue; }
    if (!SENT.test(lines[i])) continue;
    let line = lines[i].replace(/,\s*pitch:\s*false/, "");
    if (!flags[cur][k]) line = line.replace(/\s*\}(,?)\s*$/, ", pitch: false }$1");
    lines[i] = line; k++;
  }
  writeFileSync(LESSONS, lines.join("\n"));
  console.log("data/lessons.js updated");
}
