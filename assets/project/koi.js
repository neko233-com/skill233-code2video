import * as T from 'three';
const { sin, cos, pow, PI } = Math,
  tau = 2 * PI;
export function koi({ canvas, w, h, seed }) {
  const surface = canvas(w, h);
  const gpu = new T.WebGLRenderer({
    canvas: surface,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  gpu.setSize(w, h, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, w / h, 0.1, 80);
  const root = new T.Group();
  scene.add(root);
  scene.add(new T.HemisphereLight(0xfff5eb, 0x624166, 1.75));
  for (const [x, y, z, c, int] of [
    [4, 6, 3, 0xffe4ac, 2.3],
    [-4, 1, -3, 0xffcc69, 3.8],
    [1, -3, 4, 0x91e6ff, 0.53],
  ]) {
    const sun = new T.DirectionalLight(c, int);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  const deform = [];
  function patch(n, m, point, color, metal = 0.16, rough = 0.4) {
    const geom = new T.BufferGeometry(),
      verts = [],
      colors = [],
      idx = [];
    function update(t) {
      for (let j = 0, k = 0; j <= m; j++)
        for (let i = 0; i <= n; i++, k++) {
          const u = i / n,
            v = j / m;
          const P = point(u, v, t);
          if (!geom.attributes.position) {
            verts.push(...P);
            colors.push(...new T.Color(color(u, v)).toArray());
          } else geom.attributes.position.setXYZ(k, ...P);
        }
    }
    update(0);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = i + j * (n + 1),
          b = a + n + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    geom.setIndex(idx);
    geom.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      metalness: metal,
      roughness: rough,
      side: T.DoubleSide,
    });
    let mesh = new T.Mesh(geom, mat);
    mesh.frustumCulled = false;
    root.add(mesh);
    deform.push((t) => {
      update(t);
      geom.attributes.position.needsUpdate = true;
      geom.computeVertexNormals();
    });
  }
  const wag = (x, t) => 0.233 * pow(Math.max(0, 0.64 - x), 1.36) * sin(4.2 * t + 2.34 * x);
  function body(u, a, t, extra = 0) {
    const x = 1.24 - 2.39 * u,
      q = Math.sin(PI * pow(u, 0.73));
    const r = 0.47 * pow(Math.max(0, q), 0.68) + 0.087 * u + extra;
    return [x, 0.069 * sin(PI * u) + r * cos(a), r * 0.74 * sin(a) + wag(x, t)];
  }
  patch(
    44,
    32,
    (u, v, t) => body(u, v * tau, t),
    (u, v) => {
      const y = cos(v * tau),
        z = sin(v * tau);
      if (y < -0.63 + 0.12 * sin(16 * u)) return 0xffdfbb;
      if (u < 0.23 && y > 0.64) return 0xf24a14;
      if (u < 0.26 || sin(13 * u + 2 * y + seed) + 0.43 * sin(21 * u - 4 * z) > 0.76) return 0xfff1d0;
      return y > 0.86 ? 0xe0431b : y > 0 ? 0xf5530e : 0xe2370a;
    },
  );
  // Individual scalloped rows wrap the moving volume.
  for (const side of [1, -1])
    for (let row = 0; row < 6; row++) {
      const a = side * (0.38 + row * 0.32);
      patch(
        128,
        1,
        (d, j, t) => {
          const u = 0.24 + d * 0.62,
            arc = cos(PI * 2 * (d * 10 + 0.5 * (row % 2)));
          return body(u, a + side * (0.055 * arc + j * 0.018), t, 0.009);
        },
        () => 0xffbc4b,
        0.64,
        0.27,
      );
    }
  function jewel(x, y, z, s, col, metal = 0) {
    const obj = new T.Mesh(
      new T.SphereGeometry(s, 24, 16),
      new T.MeshStandardMaterial({ color: col, metalness: metal, roughness: 0.21 }),
    );
    obj.position.set(x, y, z);
    root.add(obj);
  }
  for (const side of [1, -1]) {
    jewel(0.86, 0.112, side * 0.284, 0.109, 0xffae29, 0.7);
    jewel(0.877, 0.115, side * 0.306, 0.094, 0x20172b);
    jewel(0.912, 0.151, side * 0.38, 0.026, 0xffffff);
    // Forked veil caudal fin and ribbed pectoral fins.
    patch(
      28,
      22,
      (u, v, t) => {
        const x = -1.09 - u * (0.65 + 0.48 * v + 0.33 * sin(v * PI));
        return [
          x,
          side * (0.038 + u * (0.08 + 0.61 * v) + 0.11 * sin(u * PI)) + 0.092 * u * sin(t * 4 - 3 * u),
          wag(x, t) + 0.095 * u * sin(9 * v + 5 * u + t * 3),
        ];
      },
      (u, v) =>
        u > 0.85 || v > 0.91 || Math.round(v * 22) % 4 === 0
          ? 0xffd272
          : v < 0.15 || u > 0.58
            ? 0xff781e
            : 0xd42a0a,
      0.32,
    );
    patch(
      16,
      12,
      (u, v, t) => {
        const x = 0.51 - u * (0.65 + 0.38 * v);
        return [
          x,
          -0.13 - u * (0.13 + 0.32 * sin(v * PI)) + 0.105 * u * cos(t * 4 - u * 3),
          side * (0.24 + 0.43 * u * (0.3 + v)) + wag(x, t),
        ];
      },
      (u, v) => (u > 0.78 || v > 0.89 || Math.round(v * 12) % 4 === 0 ? 0xffd686 : 0xfb641a),
      0.31,
    );
    patch(
      30,
      1,
      (u, v, t) => [
        1.19 + u * 0.16 - u * u * 0.62,
        -0.064 - 0.31 * u + 0.067 * u * sin(6 * t - 4 * u) + v * 0.014,
        side * (0.055 + 0.35 * u),
      ],
      () => 0xffcf74,
    );
  }
  patch(
    28,
    8,
    (u, v, t) => {
      let p = body(0.27 + 0.53 * u, 0, t);
      p[0] -= 0.24 * v;
      p[1] += v * 0.27 * sin(u * PI);
      p[2] += 0.07 * v * sin(5 * t - 7 * u);
      return p;
    },
    (u, v) => (v > 0.84 ? 0xffcf64 : 0xef520f),
  );
  return (t, p, x, y, size) => {
    const z = ((1 / (2 * Math.tan((camera.fov * PI) / 360))) * h * 3.72) / size;
    camera.position.set(0, 0, z);
    camera.lookAt(0, 0, 0);
    root.position.set(((x - w * 0.5) * 3.72) / size, ((h * 0.5 - y) * 3.72) / size, 0);
    root.rotation.set(
      0.13 * sin(2 * t),
      -0.23 - 0.27 * sin(t * 1.5),
      0.15 + 0.15 * sin(1.57 * t),
      'ZXY',
    );
    for (const f of deform) f(t);
    gpu.render(scene, camera);
    return surface;
  };
}
