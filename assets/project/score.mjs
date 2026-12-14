// A local 48 kHz stereo synthesizer. Cues use seconds, independent of picture rate.
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const hz = 48000,
  N = Math.round(cfg.seconds * hz),
  head = Buffer.alloc(44);
if (4 * N > 4294967259) throw Error('PCM too long for RIFF. Split the score or use external music.');
head.write('RIFF');
head.writeUInt32LE(36 + N * 4, 4);
head.write('WAVEfmt ', 8);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20);
head.writeUInt16LE(2, 22);
head.writeUInt32LE(hz, 24);
head.writeUInt32LE(4 * hz, 28);
head.writeUInt16LE(4, 32);
head.writeUInt16LE(16, 34);
head.write('data', 36);
head.writeUInt32LE(4 * N, 40);
const { sin, PI, exp, min, max, tanh, sqrt } = Math,
  tau = PI * 2;
let seed = cfg.seed >>> 0;
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}
const events = [];
function cue(at, duration, level, pan, value) {
  events.push({ at, duration, left: sqrt(1 - pan) * level, right: sqrt(1 + pan) * level, value });
}
function string(at, n, amp, pan) {
  const f = 440 * 2 ** ((n - 69) / 12);
  cue(at, 2.4, amp, pan, (t) => {
    const p = tau * f * (t + 0.00013 * sin(25 * t));
    return (
      min(1, t * 236) *
      (sin(p) * exp(-2.3 * t) +
        0.46 * sin(2.001 * p) * exp(-4 * t) +
        0.24 * sin(3.009 * p) * exp(-6 * t) +
        0.11 * sin(6.013 * p) * exp(-12 * t))
    );
  });
}
function tide(at, level) {
  let a = 0,
    b = 0;
  cue(at, 2.95, level, 0.38 * rand(), (t) => {
    const n = rand();
    a += (n - a) * 0.125;
    b += (n - b) * 0.012;
    return (a - b) * sin((PI * t) / 2.95) ** 2;
  });
}
function chime(at, key) {
  [0, 7, 12, 16].forEach((n, i) => string(at + i * 0.103, key + n, 0.113 - i * 0.016, i * 0.35 - 0.53));
}
function kick(at) {
  cue(at, 1, 0.25, 0, (t) => sin(tau * (61 * t + 2.7 * (1 - exp(-36 * t)))) * exp(-6 * t));
}
if (!cfg.music || cfg.music === 'tide') {
  for (let j = 0; j < cfg.seconds / 3; j++) {
    const at = j * 3,
      root = [50, 43, 47, 45][j % 4];
    for (const [n, pan] of [
      [root, -0.6],
      [root + 7, 0.44],
      [root + 14, 0],
    ]) {
      const f = 440 * 2 ** ((n - 69) / 12);
      cue(
        at,
        3.55,
        0.072,
        pan,
        (t) => sin((PI * t) / 3.55) ** 0.57 * (sin(tau * f * t) + 0.42 * sin(tau * 2.004 * f * t)),
      );
    }
    tide(at, 0.087);
    tide(at + 1.55, 0.074);
    const melody = [
      [74, 76, 81, 83, 81],
      [78, 74, 71, 69, 74],
      [71, 74, 76, 78, 83],
      [81, 76, 74, 69, 71],
    ][j % 4];
    melody.forEach((n, k) => string(at + [0, 0.51, 0.77, 1.53, 2.28][k], n, 0.18, k * 0.27 - 0.5));
    kick(at);
    kick(at + 1.55);
  }
  chime(cfg.seconds * 0.68, 62);
} else {
  // Quarter-note tempo, bass progression, sixteenth-note accents, melodic contour.
  const scores = {
    ambient: [61, [45, 41, 48, 43], [0, 7, 12], [24, 31, 26, 19, 24, 28]],
    drift: [83, [40, 45, 48, 43], [0, 3, 6, 10, 14], [19, 22, 24, 26, 19, 17, 14]],
    pluck: [104, [50, 45, 43, 47], [0, 2, 5, 8, 11, 12, 14], [12, 14, 19, 21, 26, 24, 19, 16]],
    pulse: [126, [38, 38, 41, 36], [2, 6, 9, 10, 14], [24, 19, 15, 26, 19, 12]],
    arcade: [154, [48, 43, 45, 41], [0, 2, 4, 6, 7, 10, 12, 14], [12, 16, 19, 24, 31, 24, 19, 16, 14]],
    breakbeat: [137, [36, 39, 34, 41], [0, 3, 7, 10, 11, 14], [24, 12, 15, 19, 26, 19, 15]],
  };
  const m = cfg.music,
    [bpm, roots, hits, notes] = scores[m],
    step = 15 / bpm;
  const dance = ['pulse', 'arcade', 'breakbeat'].includes(m);
  for (let j = 0; j * step < cfg.seconds; j++) {
    const bar = Math.floor(j / 16),
      k = j % 16,
      at = j * step,
      key = roots[bar % roots.length];
    if (k === 0) {
      const length = step * 18;
      for (const [n, pan] of [
        [key, 0],
        [key + 7, -0.57],
        [key + 14, 0.57],
      ]) {
        const f = 440 * 2 ** ((n - 69) / 12);
        cue(
          at,
          length,
          dance ? 0.049 : 0.106,
          pan,
          (t) =>
            sin((PI * t) / length) ** 0.66 * (sin(tau * f * t) + 0.34 * sin(tau * (f * 2 + 0.48) * t)),
        );
      }
      if (m === 'ambient') tide(at, 0.1);
    }
    if (hits.includes(k)) {
      const note = key + notes[(bar * hits.length + hits.indexOf(k)) % notes.length],
        pan = 0.37 * sin(j * 3);
      const f = 440 * 2 ** ((note - 69) / 12);
      if (dance) {
        cue(at, step * 2, 0.15, pan, (t) => {
          const p = tau * f * t;
          return (sin(p) + 0.42 * sin(3 * p) + 0.21 * sin(5 * p)) * exp(-(m === 'arcade' ? 6 : 13) * t);
        });
      } else {
        string(at, note, 0.164, pan);
        string(at + step * 3, note, 0.047, -pan);
      }
    }
    if (dance || m === 'drift') {
      if ((m === 'breakbeat' ? [0, 3, 7, 10, 14] : m === 'drift' ? [0, 10] : [0, 4, 8, 12]).includes(k))
        kick(at);
      if (k % 8 === 4) cue(at, 0.18, 0.1, 0, (t) => (rand() + 0.35 * sin(1193 * t)) * exp(-24 * t));
      if (k % 4 === 2 || (m === 'breakbeat' && k % 2))
        cue(at, 0.08, 0.06, 0.38 * sin(j), (t) => rand() * exp(-58 * t));
      if (dance && k % 4 === 2) {
        const f = 440 * 2 ** ((key - 69) / 12);
        cue(at, step * 2, 0.19, 0, (t) => sin(tau * f * t) * exp(-6 * t));
      }
    }
  }
}
const fd = fs.openSync(process.argv[3], 'w');
fs.writeSync(fd, head);
for (let i = 0; i < N; i += 8192) {
  const len = min(8192, N - i),
    chunk = Buffer.alloc(4 * len);
  const live = events.filter((x) => x.at < (i + len) / hz && x.at + x.duration > i / hz);
  for (let j = 0; j < len; j++) {
    const t = (i + j) / hz;
    let L = 0,
      R = 0;
    for (const x of live) {
      const q = t - x.at;
      if (q < 0 || q >= x.duration) continue;
      const v = x.value(q) * min(1, q * 600, 600 * (x.duration - q));
      L += v * x.left;
      R += v * x.right;
    }
    const envelope = min(1, (N - i - j) / min(hz * 0.47, N * 0.24)) * 30000;
    chunk.writeInt16LE(Math.round(tanh(L * 1.42) * envelope), 4 * j);
    chunk.writeInt16LE(Math.round(tanh(R * 1.42) * envelope), 4 * j + 2);
  }
  fs.writeSync(fd, chunk);
}
fs.closeSync(fd);
