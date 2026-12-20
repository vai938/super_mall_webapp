import { memo } from "react";
import {
  ATRIUM,
  CORE,
  VERTICAL_SCALE,
  VIEW_DIR,
  isGhosted,
  levelOffset,
  plateCorners,
  toScreen,
  unitCorners,
} from "./mallModel";

// SVG drawing of the mall model. It is the poster shown while the WebGL scene
// loads, the fallback when WebGL isn't available, and the small level model in
// the floor guide. Faces are painted far to near with flat shading.

const mix = (hex, target, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const t = parseInt(target.slice(1), 16);
  const ch = (v, s) => Math.round(((v >> s) & 255) * (1 - amount) + ((t >> s) & 255) * amount);
  return `rgb(${ch(n, 16)}, ${ch(n, 8)}, ${ch(n, 0)})`;
};

const PLATE_FILL = { top: "#FBFAF7", front: "#E3DED3", side: "#D3CDC0", well: "#CDC6B8" };
const OTHER_FILL = { top: "#E9E5DC", front: "#D8D2C6", side: "#CAC3B5" };
const HIGHLIGHT_FILL = { top: "#DDBB82", front: "#B08D57", side: "#8C6D3F" };
const EDGE = "rgba(22, 28, 42, 0.26)";
const BRASS = "#B08D57";

const unitFill = (unit, color, highlighted) => {
  if (highlighted) return HIGHLIGHT_FILL;
  if (!unit.shop) return OTHER_FILL;
  return { top: mix(color, "#FFFFFF", 0.2), front: color, side: mix(color, "#000000", 0.2) };
};

const pts = (frame, corners) => corners.map((p) => toScreen(frame, ...p).map((v) => v.toFixed(1)).join(",")).join(" ");

/** Top, south and east faces of a box, which are the ones facing the camera. */
function Box({ frame, corners, fill, stroke = EDGE, strokeWidth = 0.6 }) {
  const [, c1, c2, c3, c4, c5, c6, c7] = corners;
  return (
    <g stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" vectorEffect="non-scaling-stroke">
      <polygon points={pts(frame, [c3, c2, c6, c7])} fill={fill.front} />
      <polygon points={pts(frame, [c1, c2, c6, c5])} fill={fill.side} />
      <polygon points={pts(frame, [c4, c5, c6, c7])} fill={fill.top} />
    </g>
  );
}

function Plate({ frame, level }) {
  const corners = plateCorners(level);
  const [, c1, c2, c3, c4, c5, c6, c7] = corners;
  const ax = ATRIUM.length / 2;
  const az = ATRIUM.depth / 2;
  const yt = level.top;
  const yb = level.y;
  const hole = [
    [-ax, yt, -az],
    [ax, yt, -az],
    [ax, yt, az],
    [-ax, yt, az],
  ];
  const path = (list) => `M${pts(frame, list).split(" ").join("L")}Z`;
  return (
    <g strokeLinejoin="round">
      <polygon points={pts(frame, [c3, c2, c6, c7])} fill={PLATE_FILL.front} stroke={EDGE} strokeWidth="0.6" />
      <polygon points={pts(frame, [c1, c2, c6, c5])} fill={PLATE_FILL.side} stroke={EDGE} strokeWidth="0.6" />
      {/* Far walls of the atrium opening, seen through the void. */}
      <polygon
        points={pts(frame, [
          [-ax, yt, -az],
          [-ax, yt, az],
          [-ax, yb, az],
          [-ax, yb, -az],
        ])}
        fill={PLATE_FILL.well}
      />
      <polygon
        points={pts(frame, [
          [-ax, yt, -az],
          [ax, yt, -az],
          [ax, yb, -az],
          [-ax, yb, -az],
        ])}
        fill={PLATE_FILL.front}
      />
      <path d={`${path([c4, c5, c6, c7])}${path(hole)}`} fillRule="evenodd" fill={PLATE_FILL.top} stroke={BRASS} strokeWidth="0.8" />
    </g>
  );
}

function Core({ frame, model }) {
  const [bx, by] = toScreen(frame, 0, -0.5, 0);
  const [, ty] = toScreen(frame, 0, model.topY + 1.2, 0);
  const rx = CORE.radius * frame.s;
  const ry = rx * VIEW_DIR[1];
  return (
    <g aria-hidden="true">
      <rect x={bx - rx} y={ty} width={rx * 2} height={by - ty} fill="#1B2A4A" fillOpacity="0.1" />
      <line x1={bx - rx} x2={bx - rx} y1={ty} y2={by} stroke={BRASS} strokeOpacity="0.55" strokeWidth="0.7" />
      <line x1={bx + rx} x2={bx + rx} y1={ty} y2={by} stroke={BRASS} strokeOpacity="0.55" strokeWidth="0.7" />
      <ellipse cx={bx} cy={ty} rx={rx} ry={ry} fill="#E9E5DC" stroke={BRASS} strokeWidth="0.7" />
    </g>
  );
}

function Level({ frame, level, active, highlightKey, animateIn, index }) {
  const offset = levelOffset(level.number, active) * VERTICAL_SCALE * frame.s;
  const ghost = isGhosted(level.number, active);
  const units = [...level.units].sort(
    (a, b) => a.x * VIEW_DIR[0] + a.z * VIEW_DIR[2] - (b.x * VIEW_DIR[0] + b.z * VIEW_DIR[2])
  );
  return (
    <g className={animateIn ? "animate-plate-drop" : undefined} style={animateIn ? { animationDelay: `${index * 110}ms` } : undefined}>
      <g
        style={{
          transform: `translateY(${-offset}px)`,
          opacity: ghost ? 0.13 : 1,
          transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms ease",
        }}
      >
        <Plate frame={frame} level={level} />
        {units.map((unit) => {
          const highlighted = unit.key === highlightKey;
          return (
            <Box
              key={unit.key}
              frame={frame}
              corners={unitCorners(unit, 0, highlighted ? 0.28 : 0)}
              fill={unitFill(unit, level.color, highlighted)}
              stroke={highlighted ? "#7A5E33" : EDGE}
              strokeWidth={highlighted ? 1 : 0.6}
            />
          );
        })}
      </g>
    </g>
  );
}

function StackDiagram({ model, frame, active = null, highlightKey = null, animateIn = false, className = "", title }) {
  return (
    <svg
      viewBox={`0 0 ${frame.width} ${frame.height}`}
      width={frame.width}
      height={frame.height}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : "true"}
    >
      <Core frame={frame} model={model} />
      {model.levels.map((level, index) => (
        <Level
          key={level.number}
          frame={frame}
          level={level}
          index={index}
          active={active}
          highlightKey={highlightKey}
          animateIn={animateIn}
        />
      ))}
    </svg>
  );
}

export default memo(StackDiagram);
