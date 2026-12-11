import type { Group, Material, Mesh, Object3D, PerspectiveCamera, Scene } from "three";

/**
 * v3 Noor — procedural 3D scenes.
 *
 * Every scene is built from flat-shaded primitives on purpose: the rest of the app is a flat
 * printed surface, so the objects must read as cut paper under a lamp, not as a render. There are
 * no textures, no external assets and no remote fonts: the whole visual layer is geometry + light,
 * which keeps the offline PWA honest and the bundle small.
 *
 * three.js is passed in (dynamic import) so this module never runs on the server and the renderer
 * only exists on devices that ask for it.
 */
export type ScenePreset = "kaaba" | "orbit" | "path" | "lantern" | "globe" | "star" | "arches";
export type SceneState = { progress: number; step: number; total: number };

export type BuiltScene = {
  scene: Scene;
  camera: PerspectiveCamera;
  update: (time: number, state: SceneState) => void;
  /** Re-frame for the host aspect ratio; wide bands and tall panels need different distances. */
  frame: (aspect: number) => void;
  dispose: () => void;
};

type Three = typeof import("three");

const C = {
  night: 0x07251c,
  deep: 0x041a13,
  emerald: 0x14553f,
  emeraldLight: 0x4aa987,
  gold: 0xf0c268,
  goldDeep: 0xb5851f,
  cream: 0xfdf5e1,
  stone: 0xd8cbb0,
  kaaba: 0x15110e,
};

type MatOpts = { rough?: number; metal?: number; emissive?: number; emissiveIntensity?: number; opacity?: number; flat?: boolean; wire?: boolean };

function standard(THREE: Three, color: number, o: MatOpts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.7,
    metalness: o.metal ?? 0.12,
    flatShading: o.flat ?? true,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: o.opacity !== undefined,
    opacity: o.opacity ?? 1,
    wireframe: o.wire ?? false,
  });
}

function mesh(THREE: Three, parent: Object3D, geometry: Mesh["geometry"], material: Material, pos?: [number, number, number]) {
  const node = new THREE.Mesh(geometry, material);
  if (pos) node.position.set(pos[0], pos[1], pos[2]);
  parent.add(node);
  return node;
}

function glowPoints(THREE: Three, parent: Object3D, count: number, radius: number, height: number, size = 0.055, color = C.gold) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  parent.add(points);
  return points;
}

function disposeTree(root: Object3D) {
  root.traverse((object) => {
    const node = object as Mesh;
    node.geometry?.dispose?.();
    const material = node.material as Material | Material[] | undefined;
    if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
    else material?.dispose?.();
  });
}

function lights(THREE: Three, scene: Scene, warmth = 1) {
  scene.add(new THREE.AmbientLight(0x6f9a86, 1.05));
  const key = new THREE.DirectionalLight(0xffe6b0, 1.9 * warmth);
  key.position.set(5.5, 9, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x66c8a0, 0.8);
  rim.position.set(-7, 4, -6);
  scene.add(rim);
  const lamp = new THREE.PointLight(C.gold, 55, 26, 2);
  lamp.position.set(0, 3.2, 0.6);
  scene.add(lamp);
}

/* ------------------------------------------------------------------ kaaba: the haram courtyard */

function buildKaaba(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C.night, 0.022);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(0, 5.2, 15);
  camera.lookAt(0, 1.6, 0);
  lights(THREE, scene);

  const root = new THREE.Group();
  scene.add(root);

  // Mataf floor: one dark emerald disc, a lighter walking ring, and two brass guide lines.
  mesh(THREE, root, new THREE.CircleGeometry(12, 64).rotateX(-Math.PI / 2), standard(THREE, C.deep, { rough: 0.98, metal: 0.02 }));
  mesh(THREE, root, new THREE.CircleGeometry(7.4, 64).rotateX(-Math.PI / 2), standard(THREE, 0x0d3a2b, { rough: 0.9, metal: 0.05 }), [0, 0.01, 0]);
  for (const radius of [4.6, 7.35]) {
    mesh(THREE, root, new THREE.RingGeometry(radius, radius + 0.05, 96).rotateX(-Math.PI / 2), standard(THREE, C.goldDeep, { metal: 0.8, rough: 0.3, emissive: C.gold, emissiveIntensity: 0.25 }), [0, 0.03, 0]);
  }

  // The Kaaba itself: near-black cube, brass band, a door, and a lighter stone plinth.
  const kaaba = new THREE.Group();
  root.add(kaaba);
  mesh(THREE, kaaba, new THREE.BoxGeometry(3.7, 0.34, 3.7), standard(THREE, C.stone, { rough: 0.85 }), [0, 0.17, 0]);
  mesh(THREE, kaaba, new THREE.BoxGeometry(2.55, 2.8, 2.55), standard(THREE, C.kaaba, { rough: 0.92, metal: 0.05, flat: false }), [0, 1.74, 0]);
  mesh(THREE, kaaba, new THREE.BoxGeometry(2.6, 0.28, 2.6), standard(THREE, C.gold, { metal: 0.85, rough: 0.24, emissive: C.goldDeep, emissiveIntensity: 0.5 }), [0, 2.72, 0]);
  mesh(THREE, kaaba, new THREE.BoxGeometry(2.62, 0.05, 2.62), standard(THREE, C.goldDeep, { metal: 0.7, rough: 0.3 }), [0, 2.9, 0]);
  mesh(THREE, kaaba, new THREE.BoxGeometry(0.62, 1.28, 0.05), standard(THREE, C.gold, { metal: 0.9, rough: 0.2, emissive: C.goldDeep, emissiveIntensity: 0.35 }), [0, 1.35, 1.29]);

  // Arcade: twelve columns carrying half-round arches, plus two brass beams that ring the court.
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    const x = Math.cos(angle) * 8.3;
    const z = Math.sin(angle) * 8.3;
    mesh(THREE, root, new THREE.CylinderGeometry(0.13, 0.17, 2.6, 7), standard(THREE, C.stone, { rough: 0.8 }), [x, 1.3, z]);
    const arch = mesh(
      THREE,
      root,
      new THREE.TorusGeometry(0.62, 0.055, 6, 18, Math.PI),
      standard(THREE, C.cream, { rough: 0.6, emissive: C.cream, emissiveIntensity: 0.12 }),
      [x, 2.6, z],
    );
    arch.rotation.y = -angle + Math.PI / 2;
  }
  for (const y of [2.62, 3.02]) {
    mesh(THREE, root, new THREE.TorusGeometry(8.3, 0.045, 5, 96).rotateX(Math.PI / 2), standard(THREE, C.goldDeep, { metal: 0.6, rough: 0.4, emissive: C.gold, emissiveIntensity: 0.2 }), [0, y, 0]);
  }

  // Brass lamps hanging between the arches, plus the dust that catches their light.
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + 0.2;
    mesh(THREE, root, new THREE.SphereGeometry(0.085, 8, 8), standard(THREE, C.gold, { metal: 0.7, rough: 0.2, emissive: C.gold, emissiveIntensity: 2.2 }), [
      Math.cos(angle) * 7.1,
      3.3,
      Math.sin(angle) * 7.1,
    ]);
  }
  const dust = glowPoints(THREE, root, 260, 9, 6.5);

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.05 ? 1.24 : aspect < 1.45 ? 1.1 : 1;
      camera.position.set(0, 5.2 * pull, 15 * pull);
      camera.lookAt(0, 1.6, 0);
    },
    update(time) {
      root.rotation.y = time * 0.045;
      dust.rotation.y = -time * 0.02;
      dust.position.y = Math.sin(time * 0.25) * 0.25;
      camera.position.y = 5.2 + Math.sin(time * 0.22) * 0.22;
      camera.lookAt(0, 1.6, 0);
    },
    dispose: () => disposeTree(scene),
  };
}

/* ------------------------------------------------------------------- orbit: the counted rounds */

function buildOrbit(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 2.3, 9.4);
  camera.lookAt(0, 0, 0);
  lights(THREE, scene);

  const root = new THREE.Group();
  scene.add(root);

  const rings: Mesh[] = [];
  const ringSpecs: [number, number, number][] = [
    [2.65, 0.02, 0],
    [3.25, 0.018, 0.6],
    [3.85, 0.014, -0.5],
  ];
  for (const [radius, tube, tilt] of ringSpecs) {
    const ring = mesh(THREE, root, new THREE.TorusGeometry(radius, tube, 5, 96), standard(THREE, C.gold, { metal: 1, rough: 0.28, emissive: C.goldDeep, emissiveIntensity: 0.5 }));
    ring.rotation.x = Math.PI / 2.6 + tilt;
    ring.rotation.z = tilt;
    rings.push(ring);
  }

  const beads: Mesh[] = [];
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2 - Math.PI / 2;
    const bead = mesh(THREE, root, new THREE.IcosahedronGeometry(0.13, 0), standard(THREE, C.emerald, { rough: 0.5, emissive: C.gold, emissiveIntensity: 0.05 }), [
      Math.cos(angle) * 2.65,
      0,
      Math.sin(angle) * 2.65,
    ]);
    beads.push(bead);
  }

  const core = mesh(THREE, root, new THREE.IcosahedronGeometry(0.72, 1), standard(THREE, C.emerald, { rough: 0.35, metal: 0.35, emissive: C.gold, emissiveIntensity: 0.32 }));
  const coreRing = mesh(THREE, root, new THREE.TorusGeometry(1.15, 0.012, 4, 64), standard(THREE, C.cream, { emissive: C.cream, emissiveIntensity: 0.6 }), [0, 0, 0]);
  coreRing.rotation.x = Math.PI / 2;
  const dust = glowPoints(THREE, root, 90, 4.4, 3.4, 0.04);

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.02 ? 1.28 : 1;
      camera.position.set(0, 2.3 * pull, 9.4 * pull);
      camera.lookAt(0, 0, 0);
    },
    update(time, state) {
      root.rotation.y = time * 0.12;
      rings.forEach((ring, index) => {
        ring.rotation.z = time * (0.06 + index * 0.03) * (index % 2 === 0 ? 1 : -1);
      });
      core.rotation.x = time * 0.3;
      core.rotation.y = time * 0.42;
      const lit = Math.round(Math.min(1, Math.max(0, state.progress)) * 7);
      beads.forEach((bead, index) => {
        const material = bead.material as Mesh["material"] & { emissiveIntensity: number };
        material.emissiveIntensity = index < lit ? 2.6 : 0.05;
        const pulse = index < lit ? 1 + Math.sin(time * 2 + index) * 0.08 : 1;
        bead.scale.setScalar(pulse);
      });
      dust.rotation.y = -time * 0.06;
    },
    dispose: () => disposeTree(scene),
  };
}

/* ------------------------------------------------------------------------- path: the stations */

function buildPath(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C.night, 0.03);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.set(0, 3.4, 10.5);
  camera.lookAt(0, 0.6, 0);
  lights(THREE, scene, 0.9);

  const root = new THREE.Group();
  scene.add(root);

  const curves: { x: number; y: number; z: number }[] = [];
  const total = 8;
  for (let i = 0; i < total; i += 1) {
    const angle = -0.92 + (i / (total - 1)) * 1.84;
    curves.push({ x: Math.sin(angle) * 4.4, y: 0.35, z: Math.cos(angle) * 2.4 - 2.2 });
  }
  const points = curves.map((point) => new THREE.Vector3(point.x, point.y, point.z));
  const curve = new THREE.CatmullRomCurve3(points);
  const ribbon = mesh(THREE, root, new THREE.TubeGeometry(curve, 72, 0.035, 5, false), standard(THREE, C.gold, { metal: 0.7, rough: 0.3, emissive: C.gold, emissiveIntensity: 0.5 }));
  void ribbon;

  const stations: Mesh[] = [];
  curves.forEach((point, index) => {
    mesh(THREE, root, new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6), standard(THREE, C.emerald, { rough: 0.6 }), [point.x, 0.45, point.z]);
    const orb = mesh(THREE, root, new THREE.IcosahedronGeometry(0.15, 0), standard(THREE, C.cream, { rough: 0.35, emissive: C.gold, emissiveIntensity: 0.35 }), [point.x, 1.02, point.z]);
    void index;
    stations.push(orb);
  });

  const marker = mesh(THREE, root, new THREE.IcosahedronGeometry(0.3, 1), standard(THREE, C.gold, { metal: 0.6, rough: 0.2, emissive: C.gold, emissiveIntensity: 2.4 }));
  const markerHalo = mesh(THREE, root, new THREE.TorusGeometry(0.58, 0.015, 4, 48), standard(THREE, C.gold, { emissive: C.gold, emissiveIntensity: 1.2 }));
  markerHalo.rotation.x = Math.PI / 2;

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.1 ? 1.3 : 1;
      camera.position.set(0, 3.4 * pull, 10.5 * pull);
      camera.lookAt(0, 0.6, 0);
    },
    update(time, state) {
      const index = Math.min(total - 1, Math.max(0, Math.round(state.step) - 1));
      const point = curves[index] ?? curves[0];
      marker.position.set(point.x, 1.25 + Math.sin(time * 1.4) * 0.1, point.z);
      marker.rotation.y = time * 0.8;
      markerHalo.position.set(point.x, 0.42, point.z);
      markerHalo.rotation.z = time * 0.5;
      const pulse = 0.85 + Math.sin(time * 1.8) * 0.15;
      markerHalo.scale.setScalar(pulse);
      stations.forEach((orb, i) => {
        const material = orb.material as Mesh["material"] & { emissiveIntensity: number };
        material.emissiveIntensity = i <= index ? 1.6 : 0.18;
      });
      root.rotation.y = Math.sin(time * 0.16) * 0.08;
    },
    dispose: () => disposeTree(scene),
  };
}

/* ------------------------------------------------------------------------ lantern: the du'a */

function buildLantern(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 1.5, 8.2);
  camera.lookAt(0, 1.05, 0);
  lights(THREE, scene, 0.6);

  const root = new THREE.Group();
  scene.add(root);
  root.position.y = -0.2;

  const glass = new THREE.MeshStandardMaterial({
    color: C.gold,
    emissive: C.gold,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.26,
    roughness: 0.3,
    metalness: 0.1,
    flatShading: true,
  });

  mesh(THREE, root, new THREE.CylinderGeometry(0.018, 0.018, 2.4, 5), standard(THREE, C.goldDeep, { metal: 0.8, rough: 0.35 }), [0, 2.9, 0]);
  mesh(THREE, root, new THREE.CylinderGeometry(0.55, 0.38, 1.35, 6, 1, true), glass, [0, 1.7, 0]);
  mesh(THREE, root, new THREE.ConeGeometry(0.6, 0.42, 6), standard(THREE, C.gold, { metal: 0.85, rough: 0.3 }), [0, 2.58, 0]);
  mesh(THREE, root, new THREE.ConeGeometry(0.6, 0.34, 6).rotateX(Math.PI), standard(THREE, C.gold, { metal: 0.85, rough: 0.3 }), [0, 0.86, 0]);
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const edge = mesh(THREE, root, new THREE.BoxGeometry(0.045, 1.35, 0.045), standard(THREE, C.gold, { metal: 0.9, rough: 0.25 }), [Math.cos(angle) * 0.48, 1.7, Math.sin(angle) * 0.48]);
    edge.rotation.y = -angle;
  }
  for (const y of [1.02, 2.36]) {
    mesh(THREE, root, new THREE.TorusGeometry(0.5, 0.026, 5, 32).rotateX(Math.PI / 2), standard(THREE, C.gold, { metal: 0.9, rough: 0.25 }), [0, y, 0]);
  }
  const core = mesh(THREE, root, new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: 0xffe6ab }), [0, 1.68, 0]);
  const halo = new THREE.PointLight(C.gold, 26, 9, 2);
  halo.position.set(0, 1.68, 0);
  root.add(halo);
  const dust = glowPoints(THREE, root, 70, 2.6, 4, 0.035);

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.1 ? 1.22 : aspect > 2.4 ? 0.82 : 1;
      camera.position.set(0, 1.5 * pull, 8.2 * pull);
      camera.lookAt(0, 1.05, 0);
    },
    update(time) {
      root.rotation.z = Math.sin(time * 0.55) * 0.055;
      root.rotation.x = Math.cos(time * 0.42) * 0.035;
      const flicker = 1.7 + Math.sin(time * 5.1) * 0.08 + Math.sin(time * 2.3) * 0.05;
      core.scale.setScalar(flicker);
      halo.intensity = 24 + Math.sin(time * 5.1) * 4;
      dust.rotation.y = time * 0.05;
    },
    dispose: () => disposeTree(scene),
  };
}

/* ------------------------------------------------------------------------- globe: the places */

function buildGlobe(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 1.2, 8.4);
  camera.lookAt(0, 0.1, 0);
  lights(THREE, scene, 0.7);

  const root = new THREE.Group();
  scene.add(root);

  mesh(THREE, root, new THREE.IcosahedronGeometry(1.95, 3), new THREE.MeshBasicMaterial({ color: C.emeraldLight, wireframe: true, transparent: true, opacity: 0.34 }));
  mesh(THREE, root, new THREE.IcosahedronGeometry(1.88, 2), standard(THREE, C.night, { rough: 0.95, metal: 0.05 }));

  const ring = mesh(THREE, root, new THREE.TorusGeometry(2.32, 0.018, 4, 96), standard(THREE, C.gold, { metal: 0.8, rough: 0.3, emissive: C.gold, emissiveIntensity: 0.6 }));
  ring.rotation.x = Math.PI / 2.35;
  ring.rotation.z = 0.28;

  const pins: Mesh[] = [];
  const spots: [number, number][] = [
    [21.4, 39.8],
    [24.5, 46.7],
    [29.9, 52.9],
    [41.0, 29.0],
    [51.5, -0.1],
    [48.9, 2.3],
    [40.7, -74.0],
    [35.7, 139.7],
    [-33.9, 151.2],
  ];
  for (const [lat, lon] of spots) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    const r = 2.0;
    const x = -r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);
    const pin = mesh(THREE, root, new THREE.IcosahedronGeometry(0.075, 0), standard(THREE, C.gold, { metal: 0.6, rough: 0.25, emissive: C.gold, emissiveIntensity: 1.6 }), [x, y, z]);
    pins.push(pin);
  }
  const dust = glowPoints(THREE, root, 60, 4, 3, 0.03);

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.1 ? 1.26 : 1;
      camera.position.set(0, 1.2 * pull, 8.4 * pull);
      camera.lookAt(0, 0.1, 0);
    },
    update(time) {
      root.rotation.y = time * 0.16;
      root.rotation.x = Math.sin(time * 0.2) * 0.08;
      pins.forEach((pin, index) => {
        pin.scale.setScalar(1 + Math.sin(time * 2.2 + index * 0.7) * 0.18);
      });
      dust.rotation.y = -time * 0.08;
    },
    dispose: () => disposeTree(scene),
  };
}

/* ------------------------------------------------------------------------ star: the lessons */

function buildStar(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 0.2, 8.6);
  camera.lookAt(0, 0, 0);
  lights(THREE, scene, 0.8);

  const root = new THREE.Group();
  scene.add(root);

  const gold = standard(THREE, C.gold, { metal: 0.7, rough: 0.3, emissive: C.goldDeep, emissiveIntensity: 0.35 });
  const square = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const side = mesh(THREE, square, new THREE.BoxGeometry(3.1, 0.07, 0.07), gold, [0, 1.55, 0]);
    side.rotation.z = (i * Math.PI) / 2;
    side.position.set(Math.cos((i * Math.PI) / 2 + Math.PI / 2) * 1.55, Math.sin((i * Math.PI) / 2 + Math.PI / 2) * 1.55, 0);
  }
  const square2 = square.clone(true);
  square2.rotation.z = Math.PI / 4;
  root.add(square, square2);

  mesh(THREE, root, new THREE.RingGeometry(0.72, 0.8, 8), standard(THREE, C.cream, { emissive: C.cream, emissiveIntensity: 0.35 }), [0, 0, 0.01]);
  const core = mesh(THREE, root, new THREE.CircleGeometry(0.6, 8), new THREE.MeshBasicMaterial({ color: C.emerald, transparent: true, opacity: 0.85 }), [0, 0, 0.02]);
  void core;
  const halo = mesh(THREE, root, new THREE.TorusGeometry(2.35, 0.012, 4, 96), standard(THREE, C.goldDeep, { emissive: C.gold, emissiveIntensity: 0.8 }));
  const dust = glowPoints(THREE, root, 80, 4.2, 3, 0.03);

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.1 ? 1.22 : 1;
      camera.position.set(0, 0.2, 8.6 * pull);
      camera.lookAt(0, 0, 0);
    },
    update(time) {
      square.rotation.z = time * 0.18;
      square2.rotation.z = Math.PI / 4 - time * 0.14;
      halo.rotation.z = -time * 0.1;
      root.position.y = Math.sin(time * 0.5) * 0.08;
      dust.rotation.z = time * 0.03;
    },
    dispose: () => disposeTree(scene),
  };
}

/* ------------------------------------------------------------------------ arches: the more tab */

function buildArches(THREE: Three): BuiltScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C.night, 0.045);
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 90);
  camera.position.set(0, 2.4, 8.6);
  camera.lookAt(0, 2.1, -4);
  lights(THREE, scene, 0.55);

  const root = new THREE.Group();
  scene.add(root);

  for (let i = 0; i < 6; i += 1) {
    const z = -i * 1.7;
    const scale = 1 - i * 0.055;
    const arch = mesh(
      THREE,
      root,
      new THREE.TorusGeometry(2.15 * scale, 0.05, 5, 48, Math.PI),
      standard(THREE, C.gold, { metal: 0.55, rough: 0.4, emissive: C.gold, emissiveIntensity: 0.38 - i * 0.05, opacity: 0.85 - i * 0.1 }),
      [0, 2.4, z],
    );
    arch.rotation.y = 0;
    for (const side of [-1, 1]) {
      mesh(THREE, root, new THREE.BoxGeometry(0.1, 2.4, 0.1), standard(THREE, C.cream, { rough: 0.6, emissive: C.cream, emissiveIntensity: 0.08, opacity: 0.55 - i * 0.06 }), [side * 2.15 * scale, 1.2, z]);
    }
  }
  mesh(THREE, root, new THREE.PlaneGeometry(9, 24).rotateX(-Math.PI / 2), standard(THREE, C.deep, { rough: 0.95 }), [0, 0, -5]);
  const dust = glowPoints(THREE, root, 120, 4, 5, 0.04);

  return {
    scene,
    camera,
    frame(aspect) {
      const pull = aspect < 1.1 ? 1.18 : 1;
      camera.position.set(0, 2.4 * pull, 8.6 * pull);
      camera.lookAt(0, 2.1, -4);
    },
    update(time) {
      root.rotation.y = Math.sin(time * 0.12) * 0.06;
      dust.rotation.y = time * 0.03;
      camera.position.x = Math.sin(time * 0.18) * 0.32;
      camera.lookAt(0, 2.1, -4);
    },
    dispose: () => disposeTree(scene),
  };
}

const BUILDERS: Record<ScenePreset, (THREE: Three) => BuiltScene> = {
  kaaba: buildKaaba,
  orbit: buildOrbit,
  path: buildPath,
  lantern: buildLantern,
  globe: buildGlobe,
  star: buildStar,
  arches: buildArches,
};

export function buildScene(THREE: Three, preset: ScenePreset, _state: SceneState): BuiltScene {
  return (BUILDERS[preset] ?? buildKaaba)(THREE);
}
