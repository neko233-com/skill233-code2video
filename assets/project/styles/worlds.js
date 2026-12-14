const { PI, sin, cos, abs, sqrt, pow } = Math,
  T = 2 * PI,
  fract = (x) => x - Math.floor(x);
export function worlds({ c, W, H, X, Y, f, v, P, r, box, path, oval, poly, tr, end, grad, halo, t }) {
  const [a, b, d, e, g] = P;
  function stars(n, k = g) {
    for (let i = 0; i < n; i++) {
      c.globalAlpha = 0.48 + 0.37 * cos(t * 1.8 + 7 * i);
      oval((r(i) * W + 4 * t) % W, H * r(377 + i), 0.7 + 2 * r(1000 + i), k);
    }
    c.globalAlpha = 1;
  }
  function birds(x, y, n, col) {
    for (let i = 0; i < n; i++) {
      tr(x - 66 * i, y + 22 * i + 64 * sin(i * 1.7 + t * 0.6), -0.27, 1.6 - r(i));
      let m = 16 * sin(t * 4 + i);
      c.beginPath();
      c.moveTo(-31, m);
      c.quadraticCurveTo(-11, m - 4, 0, 0);
      c.quadraticCurveTo(17, m - 6, 30, m);
      c.quadraticCurveTo(12, m - 2, 0, 6);
      c.closePath();
      path(col);
      end();
    }
  }
  function land(i, y, k, h, sharp = 1) {
    let ps = [[0, H]];
    for (let j = 0; j <= 480; j++) {
      let x = (W * j) / 480,
        l = x * 0.004 + i * 14 + t * 0.04 * i;
      ps.push([
        x,
        y -
          h *
            (sin(l) +
              0.41 * cos(l * 1.9) +
              sharp * (0.21 * sin(6 * l) + 0.09 * cos(15 * l) + r(j) * 0.09)),
      ]);
    }
    poly([...ps, [W, H]], k);
  }
  if (f === 'landscape') {
    box(0, 0, W, H, grad(0, H, a, v === 2 ? b : '#fff7e2'));
    const mx = X + (v === 1 ? -142 : 108),
      my = Y - 180;
    oval(mx, my, v === 3 ? 321 : 167, v === 2 ? g : e);
    for (let i = 0; i < 6; i++) {
      const y = Y - 110 + i * 83;
      land(
        i,
        y,
        grad(
          y - 190,
          y + 92,
          i < 2 ? b : i < 4 ? d : v === 2 ? a : g,
          v === 1 ? d : i < 4 ? a : v === 2 ? a : d,
        ),
        91 + i * 9,
      );
      if (i < 4)
        for (let j = 0; j < 24; j++) {
          const x = fract(r(j) + t * 0.021 + i * 0.2) * W;
          oval(x, y + 30 + 49 * r(j + 9), 215 * r(j), v === 2 ? '#81d5b216' : '#fffee613', 0, 13);
        }
    }
    if (v === 1) {
      c.beginPath();
      c.moveTo(X, Y + 63);
      c.bezierCurveTo(X - 768, H * 0.82, X * 2, H * 0.76, X - 147, H);
      path(e, 31);
      path('#fff4c4', 8);
    }
    if (v === 2) {
      c.beginPath();
      c.rect(-1, -1, W + 2, H + 2);
      c.arc(X, Y, 432, 0, T, true);
      c.fillStyle = a;
      c.fill('evenodd');
      oval(X, Y, 438, e, 6);
      for (let i = 0; i < 32; i++) {
        const x = X - 398 + 122 * sin(i * 0.32),
          y = Y - 419 + i * 20;
        oval(x, y, 72, i % 3 ? a : d, 0, 9, i * 0.58 + 0.1 * sin(t));
      }
    }
    if (v === 3)
      for (let j = 0; j < 7; j++) {
        const y = Y + 120 + j * 39;
        oval(X - 80, y, 310 - j * 35, '#f9dab244', 0, 8);
      }
    birds(X + 134 + 99 * sin(t * 0.42), Y - 119, v === 3 ? 8 : 4, v === 2 ? a : g);
  }
  if (f === 'tide') {
    box(0, 0, W, H, grad(0, H, v === 0 ? a : d, v === 0 ? g : b, v === 0 ? b : a));
    if (v === 0) {
      oval(X + 127, Y - 175, 179, e);
      for (let i = 0; i < 9; i++) {
        let q = Y + 122 + i * 51,
          l = t * 0.7 + i * 0.84;
        let ps = [];
        for (let j = 0; j <= 180; j++) {
          let x = (W * j) / 180;
          ps.push([x, q + 52 * sin(l + x * 0.012) + 62 * cos(l + x * 0.005)]);
        }
        poly([...ps, [W, H], [0, H]], i % 2 ? b : d);
        poly(ps, g, 8);
        for (let j = 0; j < 14; j++) {
          let x = (W * j) / 14;
          tr(x, q + 52 * sin(l + x * 0.012) + 62 * cos(l + x * 0.005), 0.35 * sin(l + x * 0.012));
          for (let k = 1; k < 6; k++) {
            c.beginPath();
            c.arc(0, 0, k * 14, PI, T);
            path(g, 2);
          }
          end();
        }
      }
      tr(X - 148, Y + 33, 0.22);
      for (let j = 0; j < 52; j++) {
        const k = j * 3;
        c.beginPath();
        c.moveTo(-720, 366 + k / 3);
        c.bezierCurveTo(-92, 340 + k, -289, -516 + k, 141, -288 + k);
        c.bezierCurveTo(211, -250 + k, 211, -153 + k, 138, -102 + k * 0.19);
        path(j % 6 === 0 ? g : j < 21 ? b : d, 6);
      }
      for (let i = 0; i < 93; i++)
        oval(146 + 234 * r(i), -223 + r(200 + i) * 222 + 56 * cos(i + t * 2), 3 + 12 * r(i + 32), g);
      end();
    } else if (v === 1) {
      for (let i = 0; i < 23; i++) {
        let x = W * r(i);
        poly(
          [
            [x, 0],
            [x + 46, 0],
            [x - 323 + 77 * sin(i + t), H],
          ],
          '#7bfdff14',
        );
      }
      stars(200, '#94d7e8');
      tr(X + 49 * sin(t * 0.43), Y + 51 * sin(t), -0.19);
      c.beginPath();
      c.moveTo(-316, 6);
      c.bezierCurveTo(274, -162, 441, -18, 391, 79);
      c.bezierCurveTo(332, 223, 64, 129, -316, 6);
      path(a);
      for (let j = 0; j < 6; j++) {
        c.beginPath();
        c.moveTo(129 + j * 12, 87);
        c.quadraticCurveTo(298, 176 - j * 6, 371, 87);
        path(b, 5);
      }
      oval(316, 29, 7, e);
      oval(-339, -36, 148, a, 0, 27, 0.52 + 0.24 * sin(t * 2));
      oval(-345, 38, 148, a, 0, 29, -0.55 + 0.23 * sin(t * 2));
      oval(21, 139, 151, a, 0, 29, -0.52);
      end();
    } else if (v === 2) {
      for (let i = 0; i < 32; i++) {
        tr(r(i) * W, H + 50, 0.31 * sin(t * 0.8 + i), 0.4 + r(i + 534));
        for (let j = 0; j < 10; j++) {
          const l = r(i * 16 + j) * 451;
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(-66, -222, 232 * r(j) - 126, -l);
          c.lineCap = 'round';
          path(i % 3 === 0 ? e : i % 3 === 1 ? d : a, 17);
        }
        end();
      }
      for (let i = 0; i < 48; i++) {
        const x = fract(r(i) + 0.073 * t) * W,
          y = Y - 107 + 201 * sin(i * 0.36 + t * 0.6);
        tr(x, y, 0.12 * sin(t * 4 + i), 0.26 + r(i + 33));
        oval(0, 0, 42, g, 0, 16);
        poly(
          [
            [-26, 0],
            [-58, -16],
            [-58, 16],
          ],
          e,
        );
        oval(25, -3, 3, a);
        end();
      }
    } else {
      oval(X - 181, Y - 158, 134, g);
      land(3, Y + 50, b, 111);
      box(0, Y + 50, W, Y, grad(Y, H, d, a));
      tr(X, Y + 50, 0);
      for (let side of [-1, 1]) {
        c.save();
        c.scale(1, side);
        c.globalAlpha = side < 0 ? 0.9 : 0.53;
        let p = [
          [-377, 0],
          [-204, 171],
          [-129, 147],
          [30, 310],
          [244, 91],
          [288, 127],
          [389, 0],
        ];
        for (let i = 1; i < p.length; i++)
          poly(
            [p[i - 1], p[i], [60, 0]],
            side < 0 ? [e, g, b, g, e, b][i - 1] : [b, d, b, a, b, d][i - 1],
          );
        c.restore();
      }
      end();
      for (let i = 0; i < 143; i++) {
        let q = r(i);
        oval(fract(r(i + 13) + t * 0.025) * W, Y + 50 + q * Y, 22 + 56 * r(i + 5), '#eaffff65', 0, 2);
      }
    }
  }
  if (f === 'metro') {
    box(0, 0, W, H, grad(0, H, a, b, d));
    let horizon = H * 0.66;
    const sun = v === 1 ? 253 : 183;
    oval(X + 115 * sin(0.24 * t), Y - 97, sun, v === 3 ? g : grad(Y - sun, Y, e, d));
    if (v === 1) for (let i = 0; i < 10; i++) box(X - 433, Y - 132 + i * 27, 866, 4 + i * 1.3, b);
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < Math.ceil(W / 82) + 3; j++) {
        let id = j + k * 241,
          x = j * 82 - 100 + 18 * sin(t * 0.23 + k),
          height = 82 + r(id) * 361;
        if (v === 1 || v === 2) height *= 0.25 + (1.2 * abs(x - X)) / X;
        let y = horizon - height + k * 34;
        box(x, y, 81, height + 1, k === 0 ? b : k === 1 ? (v === 3 ? a : b) : v === 2 ? e : a);
        if (j % 3 === 1) {
          box(x + 31, y - 55, 3, 55, a);
          oval(x + 33, y - 55, 4, e);
        }
        for (let row = 0; row < height / 24; row++)
          for (let l = 0; l < 4; l++)
            if (r(299 * id + row * 29 + l) > 0.66)
              box(x + 7 + l * 18, y + 11 + 23 * row, 10, 5, j % 3 === 1 ? e : g);
        if (v === 0 && k === 2 && j % 3 === 0) {
          box(x + 4, y + 26, 30, 128, e);
          for (let l = 0; l < 5; l++) box(x + 10, y + 32 + 24 * l, 18, 12, a);
        }
      }
    let h = horizon + 68;
    box(0, h, W, H - h, v === 2 ? e : a);
    if (v === 1) {
      for (let i = -20; i < 21; i++)
        poly(
          [
            [X, h - 39],
            [X + i * 120, H],
          ],
          g,
          2,
        );
      for (let j = 0; j < 14; j++) {
        let q = fract(j / 14 + t * 0.32);
        box(0, h + (H - h) * q * q, W, 1 + 3 * q, d);
      }
    } else {
      for (let j = 0; j < 320; j++) {
        let x = W * r(j);
        box(x, h + (H - h) * r(404 + j), r(j + 43) * 18, 3, j % 2 ? g + '66' : e + '77');
      }
      if (v !== 2)
        for (let j = 0; j < 487; j++) {
          const x = r(j) * W,
            y = fract(t * 1.45 + r(j + 37)) * H;
          poly(
            [
              [x, y],
              [x - 11, y + 42],
            ],
            g + '66',
            1.2,
          );
        }
      else birds(X + 116, Y - 207, 7, e);
    }
  }
  if (f === 'cosmos') {
    stars(535);
    halo(X, Y, 553, b);
    if (v === 0) {
      tr(X, Y, -0.34);
      oval(0, 0, 464, d, 14, 112);
      oval(0, 0, 246, grad(-250, 225, e, d, a));
      c.save();
      c.clip();
      for (let i = 0; i < 42; i++) box(-270, -255 + i * 13, 540, r(i) * 11, g + '32');
      end();
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        c.ellipse(0, 0, 332 + i * 12, 91 + i * 2, 0, 0, PI);
        path(i % 3 ? e : g, i % 5 ? 3 : 8);
      }
      oval(427 * cos(t), 109 * sin(t), 24, g);
      end();
    }
    if (v === 1) {
      halo(X, Y, 487, e);
      oval(X, Y, 266, e);
      oval(X + 10 * sin(t), Y - 7, 261, a);
      halo(X + 245, Y + 89, 105, g);
      box(0, Y + 90, W, 2, e + '99');
    }
    if (v === 2) {
      tr(X, Y, -0.61 + t * 0.34);
      for (let i = 0; i < 2; i++) {
        c.rotate(PI);
        let col = i ? e : d;
        halo(214, 0, 285, col);
        oval(211, 0, 98, g);
        for (let j = 0; j < 250; j++) {
          const u = j / 250,
            x = 209 + 154 * u;
          oval(x * cos(u * 4), x * sin(u * 4), 14 * (1 - u), col);
        }
      }
      end();
    }
    if (v === 3) {
      for (let j = 0; j < 70; j++) {
        const x = fract(r(j) + t * 0.13) * W,
          y = fract(r(j + 6) + t * 0.34) * H;
        tr(x, y, -0.94, 0.16 + r(j));
        poly(
          [
            [0, 0],
            [-263, 0],
            [0, -5],
          ],
          e + 'aa',
        );
        oval(0, 0, 6, g);
        end();
      }
      land(2, H * 0.78, b, 80);
      land(1, H * 0.87, a, 109);
    }
  }
  if (f === 'botanic') {
    function leaf(x, y, angle, len, wid, col) {
      tr(x, y, angle);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-wid, -len * 0.26, -wid, -len * 0.74, 0, -len);
      c.bezierCurveTo(wid, -len * 0.82, wid, -len * 0.2, 0, 0);
      path(col);
      poly(
        [
          [0, 0],
          [0, -len * 0.86],
        ],
        a + '63',
        1.8,
      );
      end();
    }
    if (v === 0) {
      for (let i = 0; i < 33; i++) {
        let x = W * r(i),
          y = H * r(i + 12);
        oval(x, y, 61 + r(233 + i) * 119, i % 3 ? b : d, 0, 61, -0.37);
        oval(x + 22, y, 13, '#fefdee55', 0, 6);
      }
      for (let i = 0; i < 5; i++) {
        tr(X + sin(i * 5) * 470, Y + sin(i * 2) * 264, 0.19 * t + i, i ? 0.53 : 1.16);
        for (let j = 0; j < 24; j++) leaf(0, 0, j * 2.4, 242 - j * 7, 51, j < 12 ? e : g);
        oval(0, 0, 45, '#ffc54d');
        end();
      }
    }
    if (v === 1) {
      for (let i = 0; i < 25; i++) {
        tr(r(i) * W, fract(r(i + 9) + 0.043 * t) * H, sin(t + i) + i, 0.37 + 1.1 * r(i + 3));
        poly(
          [
            [0, 0],
            [0, 137],
          ],
          g,
          3,
        );
        for (let j = -41; j <= 41; j++) {
          let q = j * 0.026;
          poly(
            [
              [0, 0],
              [sin(q) * 183, -cos(q) * (163 + 14 * cos(21 * q))],
            ],
            i % 2 ? d : b,
            9,
          );
          if (j % 3 === 0)
            poly(
              [
                [0, 0],
                [sin(q) * 182, -cos(q) * 152],
              ],
              a,
              1,
            );
        }
        end();
      }
    }
    if (v === 2) {
      oval(X, Y, 339, '#ffcca62a');
      for (let j = 0; j < 6; j++) {
        tr(X, Y, (j * T) / 6 + t * 0.02);
        poly(
          [
            [0, -618],
            [26, -382],
            [-54, -164],
          ],
          a,
          27,
        );
        for (let i = 0; i < 15; i++) {
          tr(248 * r(j * 24 + i) - 133, -482 + r(31 * j + i) * 291, 0.8 * i, 0.35 + r(i + 44));
          for (let k = 0; k < 5; k++) leaf(0, 0, (T * k) / 5, 58, 38, [d, e, g][i % 3]);
          oval(0, 0, 8, '#ffde73');
          end();
        }
        end();
      }
      for (let i = 0; i < 45; i++)
        leaf(W * r(i) + 76 * sin(t + i), fract(r(i + 5) + t * 0.12) * H, i + t, 27, 13, e);
    }
    if (v === 3) {
      for (let i = 0; i < 21; i++) {
        tr(W * r(i), H + 124, 0.81 * sin(i * 5) + 0.06 * sin(t + 3 * i), 0.57 + 0.92 * r(i + 412));
        let col = [b, d, e, g][i % 4];
        for (let j = 0; j < 38; j++) {
          const w = 148 * sin((PI * (j + 2)) / 41);
          poly(
            [
              [0, 0],
              [0, -25],
            ],
            col,
            4,
          );
          for (let s of [-1, 1]) leaf(0, 0, s * 0.98, w, 17, col);
          c.translate(0, -24);
          c.rotate(0.026 * cos(i));
        }
        end();
      }
    }
  }
  if (f === 'architecture') {
    if (v === 0) {
      box(0, 0, W, H, grad(0, H, d, a));
      for (let i = 0; i <= 8; i++) {
        let q = (i + 0.5 + 0.43 * sin(t * 0.62)) / 9,
          w = 108 + q * q * W * 0.6,
          y = Y + 42 - 315 * q;
        c.beginPath();
        c.rect(0, 0, W, H);
        c.moveTo(X + w, y);
        c.arc(X, y, w, 0, -PI, true);
        c.lineTo(X - w, H);
        c.lineTo(X + w, H);
        c.closePath();
        c.fillStyle = grad(0, H, i % 2 ? d : a, i % 2 ? b : d);
        c.fill('evenodd');
        c.beginPath();
        c.arc(X, y, w, PI, T);
        path(g, 7);
      }
      oval(X, Y + 53, 74, g);
    }
    if (v === 1) {
      for (let j = 0; j < 4; j++) {
        tr(X + ((j % 2) - 0.5) * 640, Y - 250 + Math.floor(j / 2) * 519, j % 2 ? PI : 0);
        for (let i = 0; i < 12; i++) {
          const x = (i - 6 + fract(t * 0.6)) * 54,
            y = -x * 0.74;
          poly(
            [
              [x, y],
              [x + 54, y],
              [x + 54, y + 303],
              [x, y + 303],
            ],
            j % 2 ? b : d,
          );
          poly(
            [
              [x, y],
              [x + 54, y],
              [x + 163, y - 64],
              [x + 109, y - 64],
            ],
            g,
          );
        }
        oval(0, -149 + 23 * sin(4 * t), 51, e);
        end();
      }
    }
    if (v === 2) {
      oval(X - 135, Y - 183, 214, g);
      land(1, Y + 75, d, 63, 0.11);
      for (let i = -2; i <= 2; i++) {
        let x = X + i * 138,
          h = 501 - 119 * abs(i);
        box(x - 50, Y + 221 - h, 99, h, e);
        poly(
          [
            [x - 50, Y + 221 - h],
            [x - 99, Y + 248 - h],
            [x - 99, Y + 211],
            [x - 50, Y + 225],
          ],
          b,
        );
      }
      land(2, Y + 177, a, 85, 0.1);
      land(4, Y + 338, e, 87, 0.12);
    }
    if (v === 3) {
      for (let j = 0; j < 32; j++) {
        let l = fract(j / 32 + t * 0.13);
        tr(X, Y, l * 1.67 + t * 0.12);
        let w = 31 + l * l * W * 0.82;
        poly(
          [
            [-w, -w],
            [w, -w],
            [w, w],
            [-w, w],
            [-w, -w],
          ],
          j % 3 ? d : e,
          1 + l * 12,
        );
        end();
      }
      halo(X, Y, 212, b);
    }
  }
}
