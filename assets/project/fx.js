// Canvas FX in scene pixels. Re-evaluate from time, including on a random seek.
export const clamp = (x) => Math.min(1, Math.max(0, x));
export function cue(t, start, end) {
  if (!(end > start)) throw Error('cue end must follow start');
  const u = clamp((t - start) / (end - start));
  return {
    active: t >= start && t < end,
    time: t - start,
    u,
    smooth: u * u * (3 - 2 * u),
    out: 1 - (1 - u) ** 3,
  };
}
export function noise(k) {
  let v = Math.imul((k | 0) ^ 0xa511e9b3, 0x45d9f3b);
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
export function shake(c, time, power, seed = 0) {
  if (time < 0) return;
  const a = power * Math.exp(-time * 7),
    k = seed * 0.57;
  c.translate(a * Math.sin(k + time * 91), a * 0.73 * Math.sin(2.3 + k + time * 72));
}
export function bloom(c, source, canvas, radius, amount = 0.65) {
  const small = canvas(
    Math.max(1, Math.ceil(source.width / 4)),
    Math.max(1, Math.ceil(source.height / 4)),
  );
  const g = small.getContext('2d');
  return () => {
    g.clearRect(0, 0, small.width, small.height);
    g.drawImage(source, 0, 0, small.width, small.height);
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha *= amount;
    c.filter = 'blur(' + radius + 'px)';
    c.drawImage(small, 0, 0, source.width, source.height);
    c.restore();
  };
}
export function burst(
  c,
  time,
  x,
  y,
  {
    speed = 300,
    gravity = 600,
    count = 96,
    life = 1.1,
    seed = 233,
    color = '#a0f9ff',
    angle = -Math.PI / 2,
    spread = 4,
    width = 3,
  } = {},
) {
  if (time < 0 || time > life) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = color;
  c.lineCap = 'round';
  const alpha = c.globalAlpha;
  for (let i = 0; i < count; i++) {
    const k = seed + 7 * i,
      age = time / life;
    const a = angle + (noise(k) - 0.5) * spread,
      v = speed * (0.3 + 0.8 * noise(k + 1));
    const fade = clamp(1 - age / (0.35 + 0.65 * noise(k + 2)));
    if (!fade) continue;
    c.globalAlpha = alpha * fade;
    c.lineWidth = width * (0.22 + 0.86 * noise(k + 3)) * fade;
    c.beginPath();
    for (const q of [time, Math.max(0, time - 0.014 - 0.039 * noise(k + 4))])
      c.lineTo(x + v * Math.cos(a) * q, y + v * Math.sin(a) * q + (gravity * q * q) / 2);
    c.stroke();
  }
  c.restore();
}
export function trail(
  c,
  t,
  position,
  { length = 0.36, color = '#78ebff', width = 13, steps = 32 } = {},
) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  c.strokeStyle = color;
  const alpha = c.globalAlpha;
  let a = position(t);
  for (let i = 1; i <= steps; i++) {
    const u = i / steps,
      b = position(Math.max(0, t - length * u));
    c.lineWidth = width * (1 - u + 0.01);
    c.globalAlpha = alpha * (1 - u) ** 1.5;
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
    a = b;
  }
  c.restore();
}
// Use inside save/restore. Reveal a second layer along an uneven brush edge.
export function inkClip(c, w, h, progress, seed = 233) {
  const d = Math.min(w, h);
  c.beginPath();
  c.moveTo(-1, -1);
  for (let i = 0; i <= 192; i++) {
    const v = i / 192;
    c.lineTo(
      -0.3 * d +
        clamp(progress) * (w + 0.6 * d) +
        d * (0.28 * (v - 0.5) + 0.047 * Math.sin(v * 29) + 0.065 * noise(i + seed)),
      v * (h + 2) - 1,
    );
  }
  c.lineTo(-1, h + 1);
  c.closePath();
  c.clip();
}
