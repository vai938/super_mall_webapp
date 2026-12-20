// WebGL rendering of the mall model with three.js. Loaded on demand from
// MallModel.jsx so three.js stays out of the main bundle.
//
// The camera is fixed and orthographic, with the same projection as
// mallModel.project(), so hit testing and the leader lines can be worked out
// without raycasting. Frames are rendered only while something is moving.

import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  Path,
  Scene,
  Shape,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import { ATRIUM, CORE, PLATE, VIEW_DIR, isGhosted, levelOffset } from "./mallModel";

const COLORS = {
  plateTop: 0xfbfaf7,
  plateSide: 0xdad4c8,
  other: 0xe8e3d9,
  brass: 0xb08d57,
  highlight: 0xd8b47a,
  edge: 0x161c2a,
  core: 0x1b2a4a,
};

const HIGHLIGHT_RISE = 0.28;

function plateGeometry() {
  const shape = new Shape();
  const hx = PLATE.length / 2;
  const hz = PLATE.depth / 2;
  shape.moveTo(-hx, -hz);
  shape.lineTo(hx, -hz);
  shape.lineTo(hx, hz);
  shape.lineTo(-hx, hz);
  shape.lineTo(-hx, -hz);
  const ax = ATRIUM.length / 2;
  const az = ATRIUM.depth / 2;
  const hole = new Path();
  hole.moveTo(-ax, -az);
  hole.lineTo(-ax, az);
  hole.lineTo(ax, az);
  hole.lineTo(ax, -az);
  hole.lineTo(-ax, -az);
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, { depth: PLATE.thickness, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

const approach = (current, target, dt, rate) => current + (target - current) * (1 - Math.exp(-dt * rate));

export function createMallScene(canvas, { reducedMotion = false, lowPower = false, onContextLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  if (!lowPower) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  camera.position.set(VIEW_DIR[0] * 80, VIEW_DIR[1] * 80, VIEW_DIR[2] * 80);
  camera.up.set(0, 1, 0);
  camera.lookAt(0, 0, 0);

  scene.add(new HemisphereLight(0xffffff, 0xd8d0c0, 2.3));
  const sun = new DirectionalLight(0xfff3df, 1.3);
  sun.position.set(7, 20, 11);
  if (!lowPower) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 50;
    sun.shadow.bias = -0.0008;
    sun.shadow.radius = 4;
  }
  sun.target.position.set(0, 4, 0);
  scene.add(sun, sun.target);

  const disposables = new Set();
  const track = (thing) => {
    disposables.add(thing);
    return thing;
  };

  const sharedPlate = track(plateGeometry());
  const sharedPlateEdges = track(new EdgesGeometry(sharedPlate, 20));
  const coreGroup = new Group();
  scene.add(coreGroup);

  let levels = [];
  let state = { active: null, highlightKey: null };
  let frameRequested = false;
  let lastTime = 0;
  let disposed = false;

  function clearLevels() {
    for (const level of levels) {
      scene.remove(level.group);
      for (const m of level.materials) m.dispose();
      for (const g of level.geometries) g.dispose();
    }
    levels = [];
  }

  function buildCore(model) {
    coreGroup.clear();
    const height = model.topY + 1.7;
    const glass = new Mesh(
      track(new CylinderGeometry(CORE.radius, CORE.radius, height, 48, 1, true)),
      track(new MeshStandardMaterial({ color: COLORS.core, transparent: true, opacity: 0.12, roughness: 0.2, depthWrite: false }))
    );
    glass.position.y = height / 2 - 0.5;
    coreGroup.add(glass);
    const ringGeometry = track(new TorusGeometry(CORE.radius, 0.03, 8, 48));
    const ringMaterial = track(new MeshStandardMaterial({ color: COLORS.brass, roughness: 0.35, metalness: 0.6 }));
    for (const level of model.levels) {
      const ring = new Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = level.top + 0.02;
      coreGroup.add(ring);
    }
    const cap = new Mesh(ringGeometry, ringMaterial);
    cap.rotation.x = Math.PI / 2;
    cap.position.y = height - 0.5;
    coreGroup.add(cap);
  }

  function setModel(model) {
    clearLevels();
    buildCore(model);
    for (const level of model.levels) {
      const group = new Group();
      const materials = [];
      const geometries = [];
      const mat = (options) => {
        const m = new MeshStandardMaterial({ roughness: 0.86, metalness: 0, ...options });
        materials.push(m);
        return m;
      };
      const plateTop = mat({ color: COLORS.plateTop });
      const plateSide = mat({ color: COLORS.plateSide });
      const shopMat = mat({ color: level.color, roughness: 0.7 });
      const otherMat = mat({ color: COLORS.other });
      const highlightMat = mat({ color: COLORS.highlight, emissive: COLORS.brass, emissiveIntensity: 0.25, roughness: 0.45, metalness: 0.25 });
      const brassLine = new LineBasicMaterial({ color: COLORS.brass, transparent: true, opacity: 0.85 });
      const unitLine = new LineBasicMaterial({ color: COLORS.edge, transparent: true, opacity: 0.2 });
      materials.push(brassLine, unitLine);
      for (const m of materials) m.userData.baseOpacity = m.opacity;

      const plate = new Mesh(sharedPlate, [plateTop, plateSide]);
      plate.position.y = level.y;
      plate.receiveShadow = !lowPower;
      plate.castShadow = !lowPower;
      group.add(plate);
      const plateEdges = new LineSegments(sharedPlateEdges, brassLine);
      plateEdges.position.y = level.y;
      group.add(plateEdges);

      const units = level.units.map((unit) => {
        const geometry = new BoxGeometry(unit.w, unit.h, unit.d);
        const edges = new EdgesGeometry(geometry);
        geometries.push(geometry, edges);
        const mesh = new Mesh(geometry, unit.shop ? shopMat : otherMat);
        mesh.position.set(unit.x, unit.y + unit.h / 2, unit.z);
        mesh.castShadow = !lowPower;
        mesh.receiveShadow = !lowPower;
        const outline = new LineSegments(edges, unitLine);
        mesh.add(outline);
        group.add(mesh);
        return { unit, mesh, base: unit.shop ? shopMat : otherMat, rise: 0, target: 0 };
      });

      scene.add(group);
      levels.push({
        number: level.number,
        group,
        materials,
        geometries,
        units,
        highlightMat,
        offset: 0,
        offsetTarget: 0,
        opacity: 1,
        opacityTarget: 1,
        ghost: false,
      });
    }
    applyState(true);
  }

  function setGhost(level, ghost) {
    if (level.ghost === ghost) return;
    level.ghost = ghost;
    for (const m of level.materials) {
      m.transparent = true;
      m.depthWrite = !ghost && m.userData.baseOpacity === 1;
      m.needsUpdate = true;
    }
    level.group.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = !ghost && !lowPower;
    });
  }

  function applyState(snap = false) {
    for (const level of levels) {
      level.offsetTarget = levelOffset(level.number, state.active);
      const ghost = isGhosted(level.number, state.active);
      level.opacityTarget = ghost ? 0.12 : 1;
      setGhost(level, ghost);
      for (const u of level.units) {
        const highlighted = u.unit.key === state.highlightKey;
        u.target = highlighted ? 1 : 0;
        u.mesh.material = highlighted ? level.highlightMat : u.base;
      }
      if (snap || reducedMotion) {
        level.offset = level.offsetTarget;
        level.opacity = level.opacityTarget;
        for (const u of level.units) u.rise = u.target;
      }
    }
    requestRender();
  }

  function step(dt) {
    let moving = false;
    for (const level of levels) {
      level.offset = approach(level.offset, level.offsetTarget, dt, 7.5);
      level.opacity = approach(level.opacity, level.opacityTarget, dt, 9);
      if (Math.abs(level.offset - level.offsetTarget) < 0.0005) level.offset = level.offsetTarget;
      if (Math.abs(level.opacity - level.opacityTarget) < 0.002) level.opacity = level.opacityTarget;
      if (level.offset !== level.offsetTarget || level.opacity !== level.opacityTarget) moving = true;

      level.group.position.y = level.offset;
      for (const m of level.materials) {
        m.opacity = m.userData.baseOpacity * level.opacity;
        // Solid levels go back to the opaque pass once they are fully visible.
        const transparent = m.userData.baseOpacity < 1 || level.opacity < 1;
        if (m.transparent !== transparent) {
          m.transparent = transparent;
          m.needsUpdate = true;
        }
      }

      for (const u of level.units) {
        u.rise = approach(u.rise, u.target, dt, 9);
        if (Math.abs(u.rise - u.target) < 0.001) u.rise = u.target;
        else moving = true;
        const h = u.unit.h;
        const scale = 1 + (u.rise * HIGHLIGHT_RISE) / h;
        u.mesh.scale.y = scale;
        u.mesh.position.y = u.unit.y + (h * scale) / 2;
      }
    }
    return moving;
  }

  function frame(time) {
    frameRequested = false;
    if (disposed) return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = time;
    const moving = reducedMotion ? (step(10), false) : step(dt);
    renderer.render(scene, camera);
    if (moving) requestRender();
    else lastTime = 0;
  }

  function requestRender() {
    if (frameRequested || disposed) return;
    frameRequested = true;
    requestAnimationFrame(frame);
  }

  function setFrame(f) {
    renderer.setSize(f.width, f.height, false);
    camera.left = f.left;
    camera.right = f.left + f.width / f.s;
    camera.top = f.top;
    camera.bottom = f.top - f.height / f.s;
    camera.updateProjectionMatrix();
    requestRender();
  }

  function setState(next) {
    if (next.active === state.active && next.highlightKey === state.highlightKey) return;
    state = { ...state, ...next };
    applyState();
  }

  const handleLost = (event) => {
    event.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", handleLost);

  function dispose() {
    disposed = true;
    canvas.removeEventListener("webglcontextlost", handleLost);
    clearLevels();
    coreGroup.clear();
    for (const thing of disposables) thing.dispose();
    renderer.dispose();
  }

  return { setModel, setFrame, setState, dispose };
}
