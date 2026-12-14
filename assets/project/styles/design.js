const { PI, sin, cos, abs, sqrt, pow, round } = Math,
  T = 2 * PI;
export function design({
  c,
  W,
  H,
  X,
  Y,
  f,
  v,
  P,
  r,
  box,
  path,
  oval,
  poly,
  tr,
  end,
  grad,
  halo,
  type,
  t,
  title,
  subtitle,
}) {
  const [a, b, d, e, g] = P;
  function curve(n, xy, col, line) {
    c.beginPath();
    for (let j = 0; j <= n; j++) c.lineTo(...xy(j / n));
    path(col, line);
  }
  function grid(n, col) {
    for (let i = 0; i < W; i += n) box(i, 0, 1, H, col);
    for (let i = 0; i < H; i += n) box(0, i, W, 1, col);
  }
  if (f === 'fields') {
    if (v === 0) {
      box(0, 0, W, H, grad(0, H, a, b, a));
      for (let j = 0; j < 380; j++) {
        let k = j / 379,
          x = W * k,
          y = Y + 74 * sin(k * 9 + t) + 175 * cos(k * 5 - t * 0.53);
        c.globalAlpha = 0.41 + 0.27 * cos(j * 7);
        poly(
          [
            [x, y],
            [x - 125, y - 190 - 175 * r(j)],
            [x + 6, y],
          ],
          grad(y - 350, y, b + '00', d, e),
        );
        oval(x, y, 6, g, 0, 1.5);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 295; i++) oval(W * r(i), H * r(i + 1), 1 + r(i + 4), g);
    } else if (v === 1) {
      for (let j = 0; j < 101; j++) {
        const radius = 17 + j * 14;
        curve(
          245,
          (u) => {
            let k = T * u,
              rad =
                radius *
                (1 +
                  0.24 * sin(3 * k + t + 0.025 * j) +
                  0.087 * cos(k * 6 - t * 0.62 + 0.11 * j) +
                  0.057 * sin(k * 11 + 0.21 * j));
            return [X + rad * cos(k), Y + rad * sin(k)];
          },
          j % 13 === 0 ? e : j % 4 ? d : b,
          j % 13 === 0 ? 5 : 1.6,
        );
      }
    } else if (v === 2) {
      for (let j = 0; j < 123; j++) {
        let q = j / 123;
        curve(
          173,
          (u) => [u * W, Y + (102 + 265 * q) * sin(6 * u + t + q * 2.8) + 97 * cos(11 * u - 2 * t + q)],
          j % 12 === 0 ? g : q < 0.24 ? b : q < 0.6 ? d : e,
          j % 9 ? 1.8 : 3.5,
        );
      }
    } else {
      tr(X, Y, t * 0.14);
      for (let i = 0; i < 23; i++)
        curve(
          820,
          (u) => [462 * sin(3 * T * u + i * 0.023), 361 * sin(4 * T * u + t * 0.42 + i * 0.051)],
          i % 6 ? e + '72' : d,
          2,
        );
      end();
    }
  }
  if (f === 'print') {
    if (v === 0) {
      tr(X, Y, 0.08 * sin(t));
      box(-398, -389, 201, 785, b);
      box(-174, 41, 543, 342, d);
      oval(8, -175, 191, e);
      oval(271, -222, 87, g);
      for (let i = 0; i < 9; i++) box(235 + i * 18, -104, 7, 132, b);
      for (let j = 1; j < 10; j++) {
        c.beginPath();
        c.arc(-141, 79, 28 * j, 0, PI * 0.5);
        path(a, 7);
      }
      tr(-301, 90 * sin(t), 0);
      oval(0, 0, 99, g);
      end();
      end();
    } else if (v === 1) {
      c.globalCompositeOperation = 'multiply';
      for (let i = 0; i < 4; i++) {
        tr(X + 141 * cos(t * 0.7 + i * 1.52), Y + 99 * sin(t * 0.7 + i * 1.52), t * 0.16 + i);
        for (let j = 0; j < 38; j++) {
          let z = 198 + 82 * sin((j * PI) / 38);
          box(-z, j * 11 - 207, 2 * z, 6, [d, e, g, b][i]);
        }
        end();
      }
      c.globalCompositeOperation = 'source-over';
    } else if (v === 2) {
      for (let i = 0; i < 95; i++) {
        let x = r(i) * W,
          y = r(i + 459) * H + 27 * sin(i + t);
        tr(x, y, t * 0.37 + i, 0.32 + r(i + 91));
        const k = [b, d, e, g][i % 4];
        if (i % 5 === 0)
          poly(
            [
              [-69, -56],
              [63, 0],
              [-40, 75],
            ],
            k,
          );
        else if (i % 5 === 1) oval(0, 0, 41, k, 17);
        else if (i % 5 === 2) curve(24, (u) => [u * 147, 23 * sin(u * T * 3)], k, 14);
        else if (i % 5 === 3) box(-35, -39, 68, 78, k);
        else for (let j = 0; j < 25; j++) oval((j % 5) * 14, Math.floor(j / 5) * 14, 4, k);
        end();
      }
    } else {
      tr(X, Y, -0.7 + 0.07 * cos(t));
      box(-620, -40, 1342, 94, b);
      box(-416, 81, 420, 118, d);
      box(-42, -416, 69, 780, e);
      oval(237, -217, 151, e);
      oval(-229, -172, 91, b);
      for (let i = 0; i < 12; i++) box(102 + i * 38, 82, 10, 158 + i * 6, b);
      end();
    }
  }
  if (f === 'type') {
    const label = title || ['FORM', 'LOUD!', 'Muse', 'MOVE'][v],
      kicker =
        subtitle || ['INTERNATIONAL   /   01', 'MAKE IT LOUD', 'THE ART OF SLOW', 'IN MOTION'][v],
      sans = '1000 1px Arial, sans-serif';
    if (v === 0) {
      box(X - 437, Y - 401, 875, 7, b);
      box(X - 437, Y + 397, 875, 7, b);
      oval(X + 217 + 78 * cos(t), Y - 207, 136, g);
      type(label, X, Y + 46, 352, b, sans, 'center', 890);
      type(kicker, X - 431, Y + 323, 45, b, sans, 'left', 862);
      for (let j = 0; j < 9; j++) box(X - 428 + j * 34, Y - 326, 21, 97, b);
    }
    if (v === 1) {
      for (let i = -2; i <= 2; i++) {
        tr(X + sin(t * 2 + i) * 33, Y + i * 201, -0.09);
        type(label, 0, 0, 253, i === 0 ? b : i % 2 ? e : g, sans, 'center', 945, i === 0 ? 0 : 4);
        end();
      }
      tr(X + 165, Y + 122, -0.18);
      box(-216, -44, 432, 88, b);
      type(kicker, 0, 0, 51, a, sans, 'center', 406);
      end();
    }
    if (v === 2) {
      oval(X + 42 * sin(t), Y, 264, b, 0, 414, 0.12);
      oval(X, Y, 297, d, 2, 440, -0.04);
      type(label, X + 42 * sin(t), Y, 231, a, 'italic 1px Georgia,serif', 'center', 461);
      type(kicker, X + 42 * sin(t) - 25, Y + 206, 33, a, '1px Georgia,serif', 'center', 366);
    }
    if (v === 3) {
      for (let i = -5; i <= 5; i++) {
        tr(X + 109 * cos(t * 2 + i), Y + i * 135, -0.21);
        c.transform(1, 0, -0.22, 1, 0, 0);
        type(
          label,
          0,
          0,
          172,
          i === 0 ? e : i % 3 === 0 ? g : d,
          sans,
          'center',
          W * 0.91,
          i % 2 ? 4 : 0,
        );
        end();
      }
      box(X - 238, Y + 272, 476, 66, e);
      type(kicker, X, Y + 305, 42, a, sans, 'center', 446);
    }
  }
  if (f === 'pixels') {
    const u = 20,
      px = (x, y, w, h, k) => box(round(x / u) * u, round(y / u) * u, round(w) * u, round(h) * u, k);
    if (v === 3) {
      box(0, 0, W, H, grad(0, H, b, a));
      for (let j = -5; j <= 5; j++)
        for (let i = -5; i <= 5; i++) {
          let x = X + 99 * i + (j % 2) * 49.5,
            y = Y + 64 * j,
            h = 51 + round(96 + 92 * cos(0.61 * i + 0.39 * j + t * 1.6));
          poly(
            [
              [x - 49, y - h],
              [x, y - h + 26],
              [x, y + 38],
              [x - 49, y],
            ],
            b,
          );
          poly(
            [
              [x, y - h + 26],
              [x + 49, y - h],
              [x + 49, y],
              [x, y + 38],
            ],
            a,
          );
          poly(
            [
              [x, y - h - 26],
              [x + 49, y - h],
              [x, y - h + 26],
              [x - 49, y - h],
            ],
            (i + j) % 4 ? d : e,
          );
          if ((i + j) % 4 === 0) for (let k = 0; k < 3; k++) box(x + 9, y - h + 39 + k * 29, 9, 16, g);
        }
    } else if (v === 1) {
      for (let i = 0; i < 156; i++) px((W * r(i) + W - ((t * 101) % W)) % W, H * r(259 + i), 1, 1, g);
      function sprite(x, y, s, k) {
        s.forEach((row, j) =>
          [...row].forEach((p, i) => {
            if (p === '1') px(x + (i - 4) * u, y + j * u, 1, 1, k);
          }),
        );
      }
      for (let i = 0; i < 15; i++)
        sprite(
          X + ((i % 5) - 2) * 195 + 39 * sin(t * 2),
          Y - 388 + 169 * Math.floor(i / 5),
          [
            '000111000',
            '001111100',
            '011010110',
            '111111111',
            '001010100',
            i % 2 ? '010101000' : '000101010',
          ],
          [d, e, g][i % 3],
        );
      let x = X + 167 * sin(t * 2);
      sprite(x, Y + 223, ['000010000', '000111000', '001111100', '111111111', '110010011'], g);
      px(x, Y + 344, 1, 3, e);
      px(x, Y + 222 - ((t * 740) % 520), 1, 3, e);
    } else {
      px(X - 167, Y - 302, 13, 10, g);
      px(X - 193, Y - 263, 15, 6, g);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i <= W / u; i++) {
          let h = 10 + round(5 * sin(i * 0.21 + j + t * 0.31) + 2 * cos(i * 0.43 + j) + j * 4),
            y = Y + 654 - u * h;
          px(i * u, y, 1, (H - y) / u + 1, [e, d, b][j]);
        }
      for (let i = 0; i < W / 93 + 1; i++) {
        let x = i * 93,
          y = Y + 166 + 86 * r(i);
        if (v === 0) {
          px(x, y, 1, 18, e);
          for (let j = 0; j < 8; j++) px(x - j * 10, y - 168 + j * 24, j + 1, 2, e);
        } else {
          let m = 6 + Math.floor(13 * r(i));
          px(x, y - 20 * m, 5, m + 13, e);
          for (let k = 0; k < m; k++) px(x + 20, y - 20 * k, 2, 1, k % 3 ? d : g);
        }
      }
      for (let i = 0; i < 33; i++) px(r(i) * W, Y - 413 + sin(t * 2 + i) * 121, 1, 1, g);
    }
  }
  if (f === 'loom') {
    tr(X, Y, t * (v === 1 ? 0.034 : 0.084));
    if (v === 0) {
      for (let i = 0; i < 86; i++)
        curve(
          650,
          (u) => {
            let l = u * T,
              k = l * 13 + t * 0.34 + i * 0.06;
            return [327 * cos(l) + 137 * cos(k), 327 * sin(l) + 137 * sin(k)];
          },
          i % 9 ? d + 'af' : e,
          i % 9 ? 1.2 : 3.3,
        );
    }
    if (v === 1) {
      for (let j = -26; j < 27; j++) {
        let y = j * 55;
        box(-W, y, 2 * W, 43, P[1 + (abs(j) % 4)]);
        box(y, -H, 38, 2 * H, b + 'ba');
        for (let k = -17; k < 18; k++) {
          if ((k + j) % 2 === 0) box(k * 55, y, 34, 42, g + '67');
          box(-W, y + 12, 2 * W, 2, a);
          box(y + 8, -H, 2, 2 * H, a);
        }
      }
    }
    if (v === 2) {
      for (let i = 0; i < 18; i++) {
        c.rotate(T / 18);
        for (let j = 6; j > 0; j--) {
          tr(0, 0, 0.12 * sin(t + j));
          poly(
            [
              [0, -91 * j],
              [42 * j, -25 * j],
              [0, -17 * j],
              [-25 * j, -38 * j],
            ],
            P[1 + (j % 4)],
          );
          end();
        }
      }
      oval(0, 0, 69, g);
    }
    if (v === 3) {
      for (let i = 0; i < 16; i++) {
        c.rotate(T / 16);
        for (let j = 0; j < 6; j++) {
          let r = 120 + j * 170,
            ps = [
              [0, r - 111],
              [0.184 * r, r],
              [0, r + 114],
              [-0.184 * r, r],
              [0, r - 111],
            ];
          poly(ps, P[1 + ((i + j) % 4)]);
          poly(ps, a, 8);
        }
      }
      oval(0, 0, 103, g);
      oval(0, 0, 76, e);
    }
    end();
  }
  if (f === 'instrument') {
    grid(53, b + 'aa');
    tr(X, Y, 0);
    if (v === 3) {
      for (let j = 0; j < 4; j++)
        curve(
          740,
          (u) => [
            (u - 0.5) * W,
            (130 + j * 76) * sin(34 * u + t + j * 0.16) * cos(9 * u + t * 0.5) * sin(PI * u) ** 2,
          ],
          P[1 + j],
          6 - j,
        );
      for (let j = -24; j <= 24; j++) box(j * 38, -12, 2, 24, g);
    } else {
      for (let i = 0; i < 9; i++) oval(0, 0, 60 + i * 45, i % 3 ? b : d, 2);
      for (let j = 0; j < 120; j++) {
        c.rotate(T / 120);
        box(413, 0, j % 5 ? 8 : 29, 4, g);
      }
      if (v === 0) {
        tr(0, 0, 1.61 * t);
        for (let j = 0; j < 42; j++) {
          c.rotate(0.033);
          c.globalAlpha = j / 88;
          poly(
            [
              [0, 0],
              [412, 0],
              [412, 14],
            ],
            d,
          );
        }
        end();
        for (let i = 0; i < 16; i++) {
          let x = 337 * sin(i + t * 0.23),
            y = 200 * cos(i * 6 + t * 0.14);
          oval(x, y, 7, e);
          oval(x, y, 16 + 10 * sin(t * 5 + i), e, 2);
        }
      } else if (v === 1) {
        for (let i = 0; i < 12; i++) {
          c.rotate(T / 12);
          tr(0, 0, t * 0.19);
          poly(
            [
              [0, 0],
              [125, 208],
              [0, 342],
              [-125, 208],
              [0, 0],
            ],
            g,
            3,
          );
          end();
        }
        oval(0, 0, 91, e, 9);
      } else {
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.arc(0, 0, 152 + 45 * i, t * (i % 2 ? -1 : 1), t * (i % 2 ? -1 : 1) + PI * 1.47);
          path(i % 2 ? e : g, 15);
        }
        box(-64, -2, 128, 4, e);
        box(-2, -64, 4, 128, e);
      }
    }
    end();
  }
  if (f === 'light') {
    if (v === 0) {
      let z = 45 * sin(t);
      poly(
        [
          [-2, Y + 113 + z],
          [X - 154, Y - 33],
          [X - 154, Y - 21],
        ],
        g,
      );
      for (let j = 0; j < 42; j++)
        poly(
          [
            [X, Y - 68],
            [W, Y - 246 + j * 16 + z],
            [W, Y - 227 + j * 16 + z],
          ],
          'hsl(' + j * 6 + ',90%,62%)',
        );
      const tri = [
        [X, Y - 334],
        [X - 328, Y + 229],
        [X + 328, Y + 229],
        [X, Y - 334],
      ];
      poly(tri, d + '61');
      poly(tri, g, 5);
    } else if (v === 1) {
      c.globalCompositeOperation = 'screen';
      for (let j = 0; j < 75; j++) {
        const x = r(j) * W + 96 * cos(j + t * 0.42),
          y = H * r(31 + j) + 76 * sin(j + t * 0.63),
          k = P[(j % 4) + 1],
          s = 12 + 112 * r(j + 101);
        c.globalAlpha = 0.21 + 0.19 * sin(t + j);
        halo(x, y, s * 1.85, k);
        oval(x, y, s, k, 2);
        oval(x, y, s, k + '55');
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    } else if (v === 2) {
      tr(X, Y, t * 0.7);
      oval(0, 0, 457, b);
      for (let i = 0; i < 77; i++) {
        oval(0, 0, 128 + i * 4.24, i % 4 ? d + '9f' : a, 2);
      }
      for (let j = 0; j < 2; j++) {
        c.rotate(PI);
        poly(
          [
            [0, 0],
            [142, -431],
            [239, -381],
          ],
          g + '32',
        );
      }
      oval(0, 0, 153, e);
      oval(0, 0, 25, a);
      end();
    } else {
      for (let x = 0; x < W + 25; x += 27)
        for (let y = 0; y < H + 25; y += 27) {
          let l = sin(0.014 * x + t + cos(y * 0.014)) * cos(0.009 * y + 0.56 * t);
          oval(x, y, 11 + 9 * l, l > 0.2 ? b : l < -0.32 ? e : d);
        }
    }
  }
}
