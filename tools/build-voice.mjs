// 선생님 음성 만들기: node tools/build-voice.mjs <node_modules 폴더(sherpa-onnx-node)> <supertonic-3 모델 폴더> [--list]
// 화면에서 하는 말을 모두 모아 Supertonic 3의 6번 목소리로 읽고, <페이지>/voice/*.mp3 와 lines.js 를 만든다. 이미 만든 말은 건너뛴다.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createRequire } from "module";
import { execFileSync } from "child_process";
import { fileURLToPath, pathToFileURL } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const load = f => import(pathToFileURL(path.join(root, f)));
const strings = line => [...line.matchAll(/"([^"\\]*[가-힣][^"\\]*)"/g)].map(m => m[1]);

/* ── 말 모으기 ── */
async function lathe() {
  for (const f of ["profile.js", "machine.js", "tasks.js", "spoken.js"]) await load("lathe/" + f);
  const S = globalThis.SPOKEN, { LATHE: L, LTASK: K } = globalThis, out = new Set(S.list), add = t => out.add(S(t));
  const plans = [...K.TASKS, K.custom([{ d: 22.5, len: 30 }, { d: 47, len: 20 }], 1, "alu")];
  for (const t of plans) for (const l of K.LEVELS) for (const s of K.plan(t, l.tol)) add(s.say);
  const src = read("lathe/machine.js");
  for (const m of src.matchAll(/(warn|crash)\("[^;]*/g)) { const a = strings(m[0]).filter(s => /[가-힣]/.test(s)); if (m[1] === "crash") add(a[0]); else a.filter(s => /[.!]$/.test(s) && !/^부터/.test(s)).forEach(add); }
  for (const m of src.matchAll(/this\.say\("ok", "([^"]+)"/g)) add(m[1]);
  for (const what of new Set([...src.matchAll(/still\("([^"]+)"/g)].map(m => m[1]))) add(`주축이 도는 중에 ${what} 작업을 하면 안 됩니다. 완전히 멈춘 뒤에 하세요.`);
  for (const p of L.PPE) { add(`멈춰! ${p.name}${p.good ? " 착용부터!" : "부터 빼세요!"} ${p.why}`); add(`${p.name}, 다시 봐라. ${p.why}`); }
  for (const t of Object.values(L.TOOLS)) add(`${t.name}를 공구대에 끼웠다.`);
  for (const [k, t] of Object.entries(L.TAILS)) add(`심압대에 ${t.name}${k === "center" ? "를" : "을"} 끼웠다.`);
  for (const m of read("lathe/app.js").matchAll(/(teach|m\.warn)\([^;]*/g)) strings(m[0]).filter(s => /[.!]$/.test(s)).forEach(add);
  return [...out];
}
async function production() {
  for (const f of ["grader.js", "spoken.js"]) await load("production/" + f);
  const S = globalThis.SPOKEN, { STEP_NAME: N, TEST_STEPS, cycleSteps } = globalThis, out = new Set(), add = t => out.add(S(t));
  const josa = { PB1: "을", PB2: "를", PB3: "을" }, names = new Set([...TEST_STEPS, ...cycleSteps(true), ...cycleSteps(false)].map(s => s.map(n => N[n]).join(" + ")));
  for (const [pb, what] of [["PB1", "테스트"], ["PB2", "단속"], ["PB3", "연속"]]) { add(`${pb}${josa[pb]} 누르면 ${what}동작을 시작합니다`); if (pb !== "PB1") add(`매거진에 공작물을 넣은 뒤 ${pb}${josa[pb]} 누르세요`); add(`${what}동작 시작! 순서를 잘 보세요.`); }
  for (const n of names) { add(`잠깐! 1단계는 '${n}' 차례인데 'x'이(가) 일어났습니다`); add(`잠깐! '${n}'이(가) 일어나지 않습니다`); }
  add("잠깐! 끝나야 하는데"); add("좋아요! 1번째 완료, 다음 공작물을 기다립니다"); add("좋아요! 7단계를 순서대로 마쳤습니다"); add("좋아요! 비상정지 동작이 맞습니다");
  const guide = read("production/guide.js");
  for (const m of guide.matchAll(/emg\.bad = ([^;]+);/g)) for (const s of strings(m[1])) if (/습니다$|않습니다$/.test(s)) add("잠깐! " + s);
  for (const who of ["가공모터", "컨베이어"]) add(`잠깐! ${who}가 멈추지 않았습니다`);
  for (const s of strings(guide.match(/const EMG = \[.*\];/)[0])) add(s);
  for (const s of ["설비가 움직이는 동안 비상정지를 누르세요", "PB3으로 연속동작을 시작한 뒤 비상정지를 누르세요", "비상정지를 다시 눌러 해제하세요"]) add(s);
  for (let n = 0; n <= 6; n++) add(`채점 결과, 6개 항목 가운데 ${n}개를 통과했습니다.${n === 6 ? " 아주 잘했어요!" : " 틀린 항목의 까닭을 읽어 보세요."}`);
  const panel = read("production/panel3d.js"), react = panel.slice(panel.indexOf("const REACT"), panel.indexOf("const PARTS"));
  for (const s of strings(react)) add(s);
  for (const s of strings(panel.match(/const text = react .*/)[0])) add(s);
  return [...out];
}

/* ── 글자를 소리 나는 대로 ── */
const DIGIT = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"], ONE = ["", "한", "두", "세", "네", "다섯", "여섯"];
const num = n => { n = +n; if (n < 10) return DIGIT[n]; const t = Math.floor(n / 10), o = n % 10; return (t > 1 ? DIGIT[t] : "") + "십" + (o ? DIGIT[o] : ""); };
const pron = t => t.replace(/ \((폭 \d|소매[^)]*)\)/g, "").replace(/내경\(보링\)/g, "내경 보링").replace(/(\d+)°/g, (_, n) => num(n) + "도").replace(/2와/g, "이와").replace(/1\/1000/g, "천 분의 일").replace(/PB(\d)(을|를|으로)/g, (_, n, j) => `피비 ${num(n)} 버튼${j === "으로" ? j : "을"}`).replace(/PLC/g, "피엘씨").replace(/0\.8 mm/g, "영 점 팔 밀리미터").replace(/([0-6])개/g, (_, n) => n === "0" ? "영 개" : ONE[n] + " 개").replace(/0\.5초/g, "영 점 오 초")
  .replace(/(\d+) ?mm/g, (_, n) => num(n) + " 밀리미터").replace(/(\d+)초/g, (_, n) => num(n) + " 초").replace(/φ(\d+)/g, (_, n) => "파이 " + num(n)).replace(/\bX\b/g, "엑스").replace(/\bZ\b/g, "제트").replace(/X(?=[를는])/g, "엑스").replace(/Z(?=[만를는 ])/g, "제트").replace(/\d+/g, num)
  .replace(/[‘’'“”]/g, "").replace(/·/g, ", ").replace(/마아~/g, "마아!").replace(/~/g, ".").replace(/\.\.\./g, ",").replace(/([가-힣])$/, "$1.");

const [mods, model, flag] = process.argv.slice(2), jobs = { lathe: await lathe(), production: await production() };
if (flag === "--list" || !mods) { for (const k in jobs) { console.log(`== ${k} ${jobs[k].length}`); for (const t of jobs[k]) console.log(t === pron(t) ? t : `${t}   →   ${pron(t)}`); } process.exit(); }

const require = createRequire(path.join(path.resolve(mods), "x.js")), sherpa = require("sherpa-onnx-node"), m = f => path.join(model, f);
const tts = new sherpa.OfflineTts({ maxNumSentences: 1, model: { numThreads: 5, supertonic: { durationPredictor: m("duration_predictor.int8.onnx"), textEncoder: m("text_encoder.int8.onnx"), vectorEstimator: m("vector_estimator.int8.onnx"), vocoder: m("vocoder.int8.onnx"), ttsJson: m("tts.json"), unicodeIndexer: m("unicode_indexer.bin"), voiceStyle: m("voice.bin") } } });
const only = flag && flag.startsWith("--only=") ? flag.slice(7) : null;
for (const page in jobs) {
  if (only && only !== page) continue;
  const dir = path.join(root, page, "voice"), table = {}; fs.mkdirSync(dir, { recursive: true });
  for (const text of jobs[page]) {
    const say = pron(text), id = crypto.createHash("sha1").update(say).digest("hex").slice(0, 10), mp3 = path.join(dir, id + ".mp3"); table[text] = id;
    if (fs.existsSync(mp3)) continue;
    const a = tts.generate({ text: say, generationConfig: new sherpa.GenerationConfig({ sid: 6, speed: 1.12, numSteps: 12, silenceScale: 0.3, extra: { lang: "ko" } }) }), wav = path.join(dir, id + ".wav");
    sherpa.writeWave(wav, { samples: a.samples, sampleRate: a.sampleRate });
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-af", "highpass=f=80,loudnorm=I=-17:TP=-2", "-ar", "24000", "-ac", "1", "-b:a", "48k", mp3]); fs.unlinkSync(wav);
  }
  const used = new Set(Object.values(table)); for (const f of fs.readdirSync(dir)) if (f.endsWith(".mp3") && !used.has(f.slice(0, -4))) fs.unlinkSync(path.join(dir, f));
  fs.writeFileSync(path.join(dir, "lines.js"), `/* tools/build-voice.mjs 가 만든 목록: 읽을 말 → 음성 파일. AI 음성(Supertonic 3, 6번 목소리) */\nglobalThis.VOICE_LINES = ${JSON.stringify(table, null, 1)};\n`);
  console.log(page, used.size, "개");
}
