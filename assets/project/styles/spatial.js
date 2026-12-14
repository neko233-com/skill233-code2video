import * as T from 'three';
const { PI, sin, cos } = Math,
  TAU = 2 * PI;
export async function spatial({ w, h, canvas, c, X, Y, W, H, P, f, v, grad, box, oval, halo }) {
  const [a, b, d, e, g] = P,
    screen = canvas(w, h);
  const gpu = new T.WebGLRenderer({
    canvas: screen,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  gpu.setSize(w, h, false);
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  const camera = new T.OrthographicCamera(-X / 200, X / 200, Y / 200, -Y / 200, 0.01, 80);
  camera.position.set(0, 0, 12);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xfffaff, 0x686383, 1.33));
  for (let [x, y, z, col, n] of [
    [4, 6, 4, 0xfff3e0, 2.3],
    [-5, 1, 1, 0xafd9ff, 1.39],
    [0, 2, -4, 0xffffff, 3.4],
  ]) {
    const l = new T.DirectionalLight(col, n);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const env = canvas(512, 256),
    ctx = env.getContext('2d');
  ctx.fillStyle = '#0e1527';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'white' : d;
    ctx.fillRect(13 + i * 63, i % 2 ? 32 : 69, 32, 94);
  }
  ctx.fillStyle = '#ede7df';
  ctx.fillRect(0, 211, 512, 45);
  const maps = new T.CanvasTexture(env);
  maps.mapping = T.EquirectangularReflectionMapping;
  maps.colorSpace = T.SRGBColorSpace;
  scene.environment = maps;
  const animated = [];
  function mesh(geom, col, m = 0.27, r = 0.31, group = root) {
    const material = new T.MeshStandardMaterial({
      color: col,
      metalness: m,
      roughness: r,
      side: T.DoubleSide,
    });
    const obj = new T.Mesh(geom, material);
    group.add(obj);
    return obj;
  }
  const ring = (k, w, col, group = root) =>
    mesh(new T.TorusGeometry(k, w, 16, 100), col, 0.64, 0.19, group);
  const bead = (s, col, group = root) => mesh(new T.SphereGeometry(s, 24, 18), col, 0.36, 0.2, group);
  if (f === 'matter') {
    if (v === 0) {
      const points = [
        [0.01, -1.72],
        [0.71, -1.72],
        [0.7, -1.55],
        [1.18, -1.02],
        [1.39, -0.43],
        [1.31, 0.09],
        [1, 0.51],
        [0.49, 0.98],
        [0.4, 1.39],
        [0.56, 1.65],
        [0.58, 1.76],
        [0.48, 1.76],
        [0.36, 1.56],
      ];
      const cv = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)));
      mesh(new T.LatheGeometry(cv.getPoints(100), 80), g, 0.12, 0.24);
      for (let [y, r] of [
        [-1.7, 0.708],
        [1.748, 0.575],
        [-0.39, 1.402],
        [1.05, 0.471],
      ]) {
        let obj = ring(r, 0.036, e);
        obj.rotation.x = PI / 2;
        obj.position.y = y;
      }
      for (let i = 0; i < 23; i++) {
        let a = (i * TAU) / 23;
        let o = bead(0.082, b);
        o.position.set(1.16 * sin(a), 0.32, 1.16 * cos(a));
        o.scale.y = 2.9;
      }
    } else if (v === 1) {
      mesh(new T.TorusKnotGeometry(1.14, 0.389, 270, 32, 2, 3), '#dae6ff', 0.99, 0.138);
    } else if (v === 2) {
      const gem = mesh(new T.IcosahedronGeometry(1.32, 1), d, 0.52, 0.095);
      gem.material.flatShading = true;
      gem.scale.y = 1.28;
      for (let i = 0; i < 14; i++) {
        let o = mesh(new T.OctahedronGeometry(0.177), i % 2 ? g : e, 0.37, 0.1);
        o.position.set(1.91 * sin((i * TAU) / 14), 0.42 * cos(i * 5), 1.91 * cos((i * TAU) / 14));
        o.rotation.z = i;
      }
    } else
      for (let i = 0; i < 12; i++) {
        const o = mesh(new T.CapsuleGeometry(0.31, 1.14, 12, 24), P[1 + (i % 4)], 0.12, 0.19);
        o.position.set(1.24 * sin((i * TAU) / 12), 0.42 * sin(i * 2), 1.24 * cos((i * TAU) / 12));
        o.rotation.z = 0.6 * cos(i);
        o.rotation.x = i * 0.94;
        animated.push((t) => (o.rotation.y = t + i));
      }
  }
  if (f === 'kinetics') {
    if (v === 0) {
      bead(0.56, e);
      for (let i = 0; i < 5; i++) {
        const orbit = new T.Group();
        root.add(orbit);
        const r = 1 + i * 0.274;
        ring(r, 0.022, e, orbit);
        bead(0.13 + 0.035 * i, i % 2 ? g : d, orbit).position.x = r;
        animated.push((t) => orbit.rotation.set(0.45 + i * 0.132, 0.12 * i, t * (0.55 + i * 0.23) + i));
      }
    } else if (v === 1) {
      for (let i = 0; i < 27; i++) {
        const q = new T.Group();
        root.add(q);
        q.position.y = (i - 13) * 0.15;
        for (let s of [-1, 1]) bead(0.176, s < 0 ? d : e, q).position.x = s * 0.83;
        mesh(new T.CylinderGeometry(0.031, 0.031, 1.65), g, 0.19, 0.23, q).rotation.z = PI / 2;
        animated.push((t) => (q.rotation.y = i * 0.36 + t * 1.67));
      }
    } else if (v === 2) {
      const geometry = new T.BoxGeometry(0.295, 1, 0.295);
      for (let i = -4; i <= 4; i++)
        for (let j = -4; j <= 4; j++) {
          let obj = mesh(geometry, P[1 + (Math.abs(i + j) % 4)]);
          obj.position.set(i * 0.337, 0, j * 0.337);
          animated.push((t) => {
            let s = 1.38 + 0.83 * sin(t * 2 + i * 0.61 + j * 0.53);
            obj.scale.y = s;
            obj.position.y = 0.39 * (s - 1);
          });
        }
    } else {
      for (let i = 0; i < 6; i++) {
        let obj = ring(0.68 + 0.263 * i, 0.076, P[(i % 3) + 2]);
        animated.push((t) => obj.rotation.set(t * 0.87 + i * 0.4, t + 0.7 * i, i));
      }
      bead(0.36, e);
    }
  }
  if (f === 'sculpt') {
    if (v === 0) {
      for (let i = 0; i < 54; i++) {
        const q = (i * TAU) / 54,
          obj = mesh(new T.BoxGeometry(0.11, 0.89, 1.06), P[1 + (i % 4)]);
        obj.position.set(1.48 * cos(q), 1.48 * sin(q), 0);
        animated.push((t) => obj.rotation.set(2 * q + t, 0, q, 'ZXY'));
      }
    } else if (v === 1) {
      for (let i = 0; i < 36; i++) {
        const obj = mesh(new T.ConeGeometry(0.312, 1.9, 4), P[(i % 3) + 1]);
        let q = (i * TAU) / 36;
        obj.position.set(1.072 * cos(q), 1.072 * sin(q), 0);
        animated.push((t) => obj.rotation.set(0.25 * cos(t + q * 3), t + q, q + PI * 0.5, 'ZXY'));
      }
    } else if (v === 2) {
      for (let i = 0; i < 4; i++) {
        const group = new T.Group();
        root.add(group);
        ring(1.85, 0.021, i % 2 ? d : e, group);
        bead(0.178, g, group).position.x = 1.85;
        animated.push((t) => group.rotation.set(1.12, 0, (i * PI) / 4, 'ZXY'));
        const child = group.children[1];
        animated.push((t) => child.position.set(1.85 * cos(i + t * 2), 1.85 * sin(i + t * 2), 0));
      }
      for (let i = 0; i < 9; i++)
        bead(0.27, i % 2 ? d : e).position.set(0.33 * sin(i), 0.38 * cos(i), 0.28 * sin(4 * i));
    } else {
      for (let i = -3; i <= 3; i++) {
        const obj = mesh(
          new T.BoxGeometry(0.348, 2.85 - 0.44 * Math.abs(i), 0.64),
          i === 0 ? e : b,
          0.46,
          0.18,
        );
        obj.position.x = i * 0.403;
        animated.push((t) => (obj.position.y = 0.37 * sin(i + t * 2)));
      }
      ring(1.85, 0.024, g).rotation.y = 0.5;
    }
  }
  const paint = (t) => {
    for (const fn of animated) fn(t);
    root.rotation.set(0.26 + 0.12 * sin(t), t * 0.47, 0.17 * sin(t * 0.4));
    if (f === 'kinetics' && v === 2) root.rotation.set(0.65, 0.71 + 0.17 * sin(t), 0);
    if (f === 'matter' && v === 0) root.rotation.set(0.12, t * 0.56, 0.05);
    if (f === 'sculpt')
      root.rotation.set(0.37 * cos(t), 0.27 + 0.47 * sin(t * 0.7), v === 3 ? 0 : t * 0.22);
    root.position.y = 0.087 * sin(t * 1.9);
    box(0, 0, W, H, grad(0, H, a, b));
    halo(X, Y, 679, d);
    oval(X, Y + 415, 300, '#04051338', 0, 24);
    gpu.render(scene, camera);
    c.drawImage(screen, 0, 0, W, H);
  };

  paint.dispose = () => {
    maps.dispose();
    gpu.dispose();
    gpu.forceContextLoss();
  };
  return paint;
}
