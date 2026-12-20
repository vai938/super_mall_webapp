import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { LEVELS, getLevel } from "../../../data/mall";
import { pluralize } from "../../../lib/format";
import { LevelMark } from "../../../components/ui/Signage";
import { Skeleton } from "../../../components/ui/States";
import { currentOffers } from "../shopUtils";
import StackDiagram from "./StackDiagram";
import {
  VERTICAL_SCALE,
  buildModel,
  fitFrame,
  hitTest,
  isGhosted,
  levelAnchor,
  levelOffset,
  toScreen,
} from "./mallModel";

const LABEL_WIDTH = 250;
const WIDE_MIN = 700;
const ENTRANCE_MS = 110 * 4 + 900;
const loadScene = () => import("./MallScene");

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** WebGL is used when the browser supports it, unless ?model=static asks for the drawing. */
function canUseWebGL() {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).get("model") === "static") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch {
    return false;
  }
}

function useElementWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const liftStyle = (px) => ({
  transform: `translateY(${-px}px)`,
  transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms ease",
});

function LevelCounts({ stats, loading, className = "" }) {
  if (loading) return <Skeleton className="mt-1 h-3.5 w-28" />;
  return (
    <span className={`block text-[0.8125rem] text-ink-3 num ${className}`}>
      {pluralize(stats.shops, "shop")}
      {stats.offers ? `, ${pluralize(stats.offers, "offer")}` : ""}
    </span>
  );
}

/**
 * The hero's interactive model of the mall. Draws an SVG version straight
 * away, then fades to the WebGL scene once three.js has loaded. Hovering or
 * tapping a level raises it; selecting it opens the level in the floor guide.
 */
export default function MallModel({ shops, loading, highlight, onOpenLevel, onOpenShop }) {
  const stageRef = useRef(null);
  const areaRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const pointerType = useRef("mouse");

  const [reducedMotion] = useState(prefersReducedMotion);
  const [webgl, setWebgl] = useState(canUseWebGL);
  const [sceneReady, setSceneReady] = useState(false);
  const [entranceDone, setEntranceDone] = useState(reducedMotion);
  const [posterGone, setPosterGone] = useState(false);
  const [hoverLevel, setHoverLevel] = useState(null);
  const [touchLevel, setTouchLevel] = useState(null);
  const [tip, setTip] = useState(null);
  const [canHover] = useState(() => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches);

  const stageWidth = useElementWidth(stageRef);
  const wide = stageWidth >= WIDE_MIN;
  const modelWidth = Math.max(0, wide ? stageWidth - LABEL_WIDTH : stageWidth);
  const height = wide ? Math.round(Math.min(600, Math.max(440, modelWidth * 0.96))) : Math.round(modelWidth * 0.8);

  const model = useMemo(() => buildModel(shops), [shops]);
  const frame = useMemo(
    () => (modelWidth > 0 ? fitFrame(model, modelWidth, height, wide ? 20 : 8) : null),
    [model, modelWidth, height, wide]
  );

  const stats = useMemo(() => {
    const byLevel = {};
    for (const l of LEVELS) byLevel[l.number] = { shops: 0, offers: 0 };
    for (const s of shops) {
      const entry = byLevel[Number(s.shopFloor)];
      if (!entry) continue;
      entry.shops += 1;
      entry.offers += currentOffers(s).length;
    }
    return byLevel;
  }, [shops]);

  const active = hoverLevel ?? touchLevel ?? highlight?.level ?? null;
  const highlightKey = highlight?.key ?? null;
  const showCanvas = webgl && sceneReady && entranceDone;

  // One orchestrated entrance: the plates settle into place, then the labels draw in.
  useEffect(() => {
    if (entranceDone) return undefined;
    const t = setTimeout(() => setEntranceDone(true), ENTRANCE_MS);
    return () => clearTimeout(t);
  }, [entranceDone]);

  useEffect(() => {
    if (!showCanvas) return undefined;
    const t = setTimeout(() => setPosterGone(true), 750);
    return () => clearTimeout(t);
  }, [showCanvas]);

  // Load three.js and create the scene once there is room to draw it.
  const hasFrame = Boolean(frame);
  useEffect(() => {
    if (!webgl || !hasFrame) return undefined;
    let cancelled = false;
    let scene = null;
    loadScene()
      .then(({ createMallScene }) => {
        if (cancelled || !canvasRef.current) return;
        scene = createMallScene(canvasRef.current, {
          reducedMotion,
          lowPower: window.matchMedia("(max-width: 640px)").matches,
          onContextLost: () => {
            setWebgl(false);
            setPosterGone(false);
          },
        });
        sceneRef.current = scene;
        setSceneReady(true);
      })
      .catch(() => {
        if (!cancelled) setWebgl(false);
      });
    return () => {
      cancelled = true;
      scene?.dispose();
      sceneRef.current = null;
      setSceneReady(false);
    };
  }, [webgl, hasFrame, reducedMotion]);

  useEffect(() => {
    if (sceneReady) sceneRef.current?.setModel(model);
  }, [sceneReady, model]);

  useEffect(() => {
    if (sceneReady && frame) sceneRef.current?.setFrame(frame);
  }, [sceneReady, frame]);

  useEffect(() => {
    if (sceneReady) sceneRef.current?.setState({ active, highlightKey });
  }, [sceneReady, active, highlightKey, model]);

  const pointFrom = (event) => {
    const rect = areaRef.current.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };

  const handlePointerMove = (event) => {
    pointerType.current = event.pointerType;
    if (event.pointerType !== "mouse" || !frame) return;
    const point = pointFrom(event);
    const hit = hitTest(model, frame, active, point);
    setHoverLevel(hit?.level ?? null);
    setTip(hit?.unit ? { unit: hit.unit, level: hit.level, x: point[0], y: point[1] } : null);
  };

  const handlePointerLeave = () => {
    setHoverLevel(null);
    setTip(null);
  };

  const handleClick = (event) => {
    if (!frame) return;
    const hit = hitTest(model, frame, active, pointFrom(event));
    if (pointerType.current !== "mouse") {
      // Touch: the first tap raises a level, the second opens it.
      if (!hit) return setTouchLevel(null);
      if (touchLevel !== hit.level) return setTouchLevel(hit.level);
    }
    if (!hit) return;
    if (hit.unit?.shop) onOpenShop(hit.unit.shop);
    else onOpenLevel(hit.level);
  };

  const enterLevel = useCallback((n) => setHoverLevel(n), []);
  const leaveLevel = useCallback(() => setHoverLevel(null), []);

  const offsetPx = (n) => (frame ? levelOffset(n, active) * VERTICAL_SCALE * frame.s : 0);
  const levelsTopDown = frame ? [...model.levels].reverse() : [];

  const marker = (() => {
    if (!frame || !highlightKey) return null;
    for (const level of model.levels) {
      const unit = level.units.find((u) => u.key === highlightKey);
      if (unit) {
        const [x, y] = toScreen(frame, unit.x, unit.y + unit.h + 0.28, unit.z);
        return { x, y, level: level.number, unit };
      }
    }
    return null;
  })();

  const hint = touchLevel
    ? `Level ${touchLevel} is raised. Tap it again to open it in the floor guide, or tap a coloured unit to see the shop.`
    : canHover
      ? "Point at a level to raise it. Select a level to open its floor plan, or a coloured unit to see the shop."
      : "Tap a level to raise it, then tap again to open its floor plan.";

  return (
    <div className="relative">
      <div ref={stageRef} className="relative w-full" style={{ height: frame ? height : wide ? 520 : 320 }}>
        {frame && (
          <>
            <div
              ref={areaRef}
              className={`absolute left-0 top-0 touch-manipulation ${tip || hoverLevel ? "cursor-pointer" : ""}`}
              style={{ width: frame.width, height: frame.height }}
              onPointerMove={handlePointerMove}
              onPointerDown={(e) => (pointerType.current = e.pointerType)}
              onPointerLeave={handlePointerLeave}
              onClick={handleClick}
              role="img"
              aria-label="Model of Vista Square's five levels. Coloured blocks are shops in the directory."
            >
              {!posterGone && (
                <StackDiagram
                  model={model}
                  frame={frame}
                  active={active}
                  highlightKey={highlightKey}
                  animateIn={!reducedMotion}
                  className="absolute inset-0"
                />
              )}
              {webgl && (
                <canvas
                  ref={canvasRef}
                  aria-hidden="true"
                  className="absolute inset-0 transition-opacity duration-700 ease-weighted"
                  style={{ width: frame.width, height: frame.height, opacity: showCanvas ? 1 : 0 }}
                />
              )}

              {marker && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0"
                  style={{ ...liftStyle(offsetPx(marker.level)), translate: `${marker.x}px ${marker.y}px` }}
                >
                  <span className="absolute bottom-0 left-0 h-7 w-px -translate-x-1/2 bg-brass-deep" />
                  <span className="absolute bottom-7 left-0 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-navy px-2 py-1 text-xs font-semibold text-white shadow-lift">
                    Unit <span className="num">{marker.unit.shop.shopNumber}</span>
                  </span>
                </div>
              )}

              {tip && (
                <div
                  className="pointer-events-none absolute z-10 max-w-[15rem] rounded-[3px] border border-line bg-surface/95 px-3 py-2 text-sm shadow-lift backdrop-blur"
                  style={{
                    left: Math.min(tip.x + 16, frame.width - 200),
                    top: Math.max(tip.y - 58, 4),
                  }}
                >
                  <span className="block text-xs font-semibold text-ink-3">
                    Unit <span className="num">{tip.unit.shop.shopNumber}</span>, level {tip.level}
                  </span>
                  <span className="block font-display text-[1.05rem] font-[700] leading-tight text-ink">
                    {tip.unit.shop.shopName}
                  </span>
                </div>
              )}
            </div>

            {wide && (
              <>
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 overflow-visible"
                  width={stageWidth}
                  height={height}
                >
                  {levelsTopDown.map((level, i) => {
                    const [ax, ay] = levelAnchor(frame, level);
                    const ghost = isGhosted(level.number, active);
                    const on = active === level.number;
                    return (
                      <g key={level.number} style={{ ...liftStyle(offsetPx(level.number)), opacity: ghost ? 0.35 : 1 }}>
                        <line
                          x1={ax + 6}
                          x2={frame.width + 22}
                          y1={ay}
                          y2={ay}
                          pathLength="1"
                          strokeDasharray="1"
                          stroke={on ? "#1B2A4A" : "#B08D57"}
                          strokeWidth={on ? 1.2 : 0.9}
                          className={reducedMotion ? undefined : "animate-leader-draw"}
                          style={{ animationDelay: `${900 + (4 - i) * 90}ms`, transition: "stroke 300ms ease" }}
                        />
                        <circle cx={ax} cy={ay} r={on ? 3.5 : 2.5} fill={on ? "#1B2A4A" : "#B08D57"} style={{ transition: "r 300ms ease" }} />
                      </g>
                    );
                  })}
                </svg>

                <ol aria-label="Levels" className="absolute top-0" style={{ left: frame.width + 26, width: LABEL_WIDTH - 26 }}>
                  {levelsTopDown.map((level, i) => {
                    const [, ay] = levelAnchor(frame, level);
                    const ghost = isGhosted(level.number, active);
                    const on = active === level.number;
                    const info = getLevel(level.number);
                    return (
                      <li
                        key={level.number}
                        className="absolute inset-x-0"
                        style={{ top: ay - 26, ...liftStyle(offsetPx(level.number)), opacity: ghost ? 0.45 : 1 }}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenLevel(level.number)}
                          onPointerEnter={() => enterLevel(level.number)}
                          onPointerLeave={leaveLevel}
                          onFocus={() => enterLevel(level.number)}
                          onBlur={leaveLevel}
                          className={`group flex w-full items-center gap-3 rounded-[3px] py-1.5 pl-1 pr-2 text-left ${
                            reducedMotion ? "" : "animate-fade-in"
                          }`}
                          style={reducedMotion ? undefined : { animationDelay: `${1000 + (4 - i) * 90}ms`, animationDuration: "500ms" }}
                        >
                          <LevelMark level={level.number} size="lg" filled={on} />
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block font-display text-[1.15rem] font-[700] leading-tight transition-colors ${
                                on ? "text-navy" : "text-ink"
                              }`}
                            >
                              {info.name}
                            </span>
                            <LevelCounts stats={stats[level.number]} loading={loading} />
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 transition-[transform,opacity] duration-300 ${
                              on ? "translate-x-0 text-navy opacity-100" : "-translate-x-1 opacity-0"
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </>
        )}
      </div>

      <p className="mt-3 max-w-[60ch] text-[0.8125rem] leading-snug text-ink-3" aria-live="polite">
        {hint}
      </p>

      {!wide && (
        <ol aria-label="Levels" className="mt-5 divide-y divide-line border-y border-line">
          {[...LEVELS].reverse().map((level) => {
            const on = active === level.number;
            return (
              <li key={level.number}>
                <button
                  type="button"
                  onClick={() => onOpenLevel(level.number)}
                  onFocus={() => enterLevel(level.number)}
                  onBlur={leaveLevel}
                  className="flex min-h-[60px] w-full items-center gap-3 py-2.5 text-left"
                >
                  <LevelMark level={level.number} size="md" filled={on} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[1.05rem] font-[700] leading-tight">{level.name}</span>
                    <span className="block truncate text-[0.8125rem] text-ink-3">{level.zone}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <LevelCounts stats={stats[level.number]} loading={loading} />
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
