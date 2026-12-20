// Geometry for the five-level mall model.
//
// Pure functions with no three.js dependency: the WebGL scene, the SVG
// fallback and the floor guide's plan all read the same layout, so a unit
// sits in the same place in every view. World units are arbitrary; x runs
// along the mall's long side, y is up and z points south, towards the viewer.

import { LEVELS, levelColor } from "../../../data/mall";

const deg = (d) => (d * Math.PI) / 180;

/** Camera direction: azimuth from +z towards +x, elevation above the horizon. */
export const VIEW = { az: deg(38), el: deg(27) };

export const PLATE = { length: 14, depth: 7.4, thickness: 0.34, spacing: 2.15 };
export const ATRIUM = { length: 4.4, depth: 1.3 };
export const CORE = { radius: 0.4 };

const ROW_DEPTH = 2.2;
const MARGIN = 0.42;
const GAP = 0.16;
const UNIT_HEIGHT = 0.66;
const OTHER_HEIGHT = 0.4;
const MIN_COLUMNS = 4;

/** Vertical movement when a level is chosen: it lifts, the levels above make room. */
export const LIFT = { active: 0.38, above: 0.62 };

const sa = Math.sin(VIEW.az);
const ca = Math.cos(VIEW.az);
const se = Math.sin(VIEW.el);
const ce = Math.cos(VIEW.el);

/** Unit vector from the scene towards the camera. */
export const VIEW_DIR = [ce * sa, se, ce * ca];

/** Orthographic projection to screen space (x right, y up), matching the WebGL camera. */
export const project = (x, y, z) => [x * ca - z * sa, -x * se * sa + y * ce - z * se * ca];

/** Screen distance covered by one world unit of vertical movement. */
export const VERTICAL_SCALE = ce;

/**
 * Splits a level's shops into the two rows of units either side of the
 * concourse. Shops alternate north and south in unit order and are spread
 * along each row; spare positions are other units that aren't in the directory.
 */
export function levelSlots(shopsOnLevel) {
  const sorted = [...shopsOnLevel].sort((a, b) => Number(a.shopNumber) - Number(b.shopNumber));
  const columns = Math.max(MIN_COLUMNS, Math.ceil(sorted.length / 2));
  const row = (list, shift) => {
    // Spread a row's shops along the frontage, staggered between the two rows.
    const slots = Array(columns).fill(null);
    list.forEach((shop, i) => {
      slots[Math.min(columns - 1, Math.floor(((i + shift) * columns) / list.length))] = shop;
    });
    return slots;
  };
  const north = row(sorted.filter((_, i) => i % 2 === 0), 0.25);
  const south = row(sorted.filter((_, i) => i % 2 === 1), 0.75);
  return { columns, north, south };
}

const levelBase = (number) => (number - 1) * PLATE.spacing;

/** Builds the model: one plate per level with its units. */
export function buildModel(shops) {
  const levels = LEVELS.map((info) => {
    const onLevel = shops.filter((s) => Number(s.shopFloor) === info.number);
    const { columns, north, south } = levelSlots(onLevel);
    const usable = PLATE.length - MARGIN * 2;
    const width = (usable - GAP * (columns - 1)) / columns;
    const y = levelBase(info.number);
    const top = y + PLATE.thickness;
    const rowZ = {
      north: -PLATE.depth / 2 + MARGIN + ROW_DEPTH / 2,
      south: PLATE.depth / 2 - MARGIN - ROW_DEPTH / 2,
    };

    const units = [];
    for (const [row, list] of [
      ["north", north],
      ["south", south],
    ]) {
      list.forEach((shop, column) => {
        units.push({
          key: shop ? shop.id : `L${info.number}-${row}-${column}`,
          shop,
          row,
          column,
          x: -PLATE.length / 2 + MARGIN + column * (width + GAP) + width / 2,
          z: rowZ[row],
          w: width,
          d: ROW_DEPTH,
          h: shop ? UNIT_HEIGHT : OTHER_HEIGHT,
          y: top,
        });
      });
    }

    return { number: info.number, name: info.name, color: levelColor(info.number), y, top, units };
  });

  return { levels, topY: levelBase(LEVELS.length) + PLATE.thickness };
}

/** Lift for a level given the active one. */
export const levelOffset = (number, active) => {
  if (!active) return 0;
  if (number === active) return LIFT.active;
  return number > active ? LIFT.above : 0;
};

/** Levels above the active one turn translucent so the active level can be seen. */
export const isGhosted = (number, active) => Boolean(active) && number > active;

/** The eight corners of a box. */
export const boxCorners = (x0, x1, y0, y1, z0, z1) => [
  [x0, y0, z0],
  [x1, y0, z0],
  [x1, y0, z1],
  [x0, y0, z1],
  [x0, y1, z0],
  [x1, y1, z0],
  [x1, y1, z1],
  [x0, y1, z1],
];

export const plateCorners = (level, offset = 0) =>
  boxCorners(
    -PLATE.length / 2,
    PLATE.length / 2,
    level.y + offset,
    level.top + offset,
    -PLATE.depth / 2,
    PLATE.depth / 2
  );

export const unitCorners = (unit, offset = 0, extra = 0) =>
  boxCorners(
    unit.x - unit.w / 2,
    unit.x + unit.w / 2,
    unit.y + offset,
    unit.y + unit.h + extra + offset,
    unit.z - unit.d / 2,
    unit.z + unit.d / 2
  );

/**
 * Fits the model into a width x height viewport. Returns the scale in pixels
 * per world unit and the projected coordinates of the viewport's top-left
 * corner, which is all either renderer needs.
 */
export function fitFrame(model, width, height, padding = 16) {
  const points = [];
  for (const level of model.levels) {
    const lifted = LIFT.above + LIFT.active;
    for (const p of plateCorners(level, 0)) points.push(project(...p));
    for (const p of plateCorners(level, lifted)) points.push(project(...p));
    for (const unit of level.units) {
      for (const p of unitCorners(unit, lifted, 0.2)) points.push(project(...p));
    }
  }
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const s = Math.max(
    1,
    Math.min((width - padding * 2) / (maxX - minX), (height - padding * 2) / (maxY - minY))
  );
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { s, width, height, left: cx - width / 2 / s, top: cy + height / 2 / s };
}

/** World point to viewport pixels. */
export const toScreen = (frame, x, y, z) => {
  const [px, py] = project(x, y, z);
  return [(px - frame.left) * frame.s, (frame.top - py) * frame.s];
};

/** Where a level's leader line meets the plate: its right-hand corner. */
export const levelAnchor = (frame, level) => toScreen(frame, PLATE.length / 2, level.top, -PLATE.depth / 2);

// Hit testing in screen space, shared by both renderers.

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function convexHull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

function insideConvex(hull, point) {
  for (let i = 0; i < hull.length; i += 1) {
    if (cross(hull[i], hull[(i + 1) % hull.length], point) < 0) return false;
  }
  return true;
}

const hullOf = (frame, corners) => convexHull(corners.map((p) => toScreen(frame, ...p)));

/**
 * Finds the level and unit under a viewport point. Solid levels win over
 * translucent ones, nearer (higher) levels over lower ones.
 */
export function hitTest(model, frame, active, point) {
  let ghostHit = null;
  for (let i = model.levels.length - 1; i >= 0; i -= 1) {
    const level = model.levels[i];
    const offset = levelOffset(level.number, active);
    const corners = [
      ...plateCorners(level, offset),
      ...level.units.flatMap((u) => unitCorners(u, offset).slice(4)),
    ];
    if (!insideConvex(hullOf(frame, corners), point)) continue;

    if (isGhosted(level.number, active)) {
      ghostHit = ghostHit || { level: level.number, unit: null };
      continue;
    }
    // Nearest unit first: sort by depth towards the camera.
    const units = [...level.units].sort(
      (a, b) => b.x * VIEW_DIR[0] + b.z * VIEW_DIR[2] - (a.x * VIEW_DIR[0] + a.z * VIEW_DIR[2])
    );
    const unit = units.find((u) => u.shop && insideConvex(hullOf(frame, unitCorners(u, offset)), point)) || null;
    return { level: level.number, unit };
  }
  return ghostHit;
}
