"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Stage,
  Layer,
  Rect,
  Line,
  Circle,
  Text,
  Image as KonvaImage,
  Group,
} from "react-konva";
import type Konva from "konva";
import { useCampaignStore } from "@/lib/store/campaign-store";
import type { MapData } from "@/types/map";
import { loadAssetBlob, saveAssetBlob } from "@/lib/indexeddb/client";
import { v4 as uuid } from "uuid";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const TILE_COLORS: Record<number, string> = {
  0: "#2a2a2a",
  1: "#3d4a35",
  2: "#2f3d4f",
  3: "#4a3d2f",
  4: "#5c5c5c",
};

type MapTool = "pan" | "move" | "brush" | "aoe";

function drawHexPath(cx: number, cy: number, r: number): number[] {
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  return pts;
}

function cellsInDisk(
  cx: number,
  cy: number,
  rCells: number,
  cols: number,
  rows: number,
): { gx: number; gy: number }[] {
  const out: { gx: number; gy: number }[] = [];
  const r2 = (rCells + 0.35) ** 2;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const px = gx - cx + 0.5;
      const py = gy - cy + 0.5;
      if (px * px + py * py <= r2) out.push({ gx, gy });
    }
  }
  return out;
}

function cellsAlongRay(
  cx: number,
  cy: number,
  lengthCells: number,
  rotationDeg: number,
  cols: number,
  rows: number,
): { gx: number; gy: number }[] {
  const rad = (rotationDeg * Math.PI) / 180;
  const seen = new Set<string>();
  const out: { gx: number; gy: number }[] = [];
  for (let i = 0; i < lengthCells; i++) {
    const gx = Math.round(cx + Math.cos(rad) * i);
    const gy = Math.round(cy + Math.sin(rad) * i);
    const key = `${gx},${gy}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) out.push({ gx, gy });
  }
  return out;
}

function cellsInCone(
  cx: number,
  cy: number,
  radiusCells: number,
  rotationDeg: number,
  spreadDeg: number,
  cols: number,
  rows: number,
): { gx: number; gy: number }[] {
  const out: { gx: number; gy: number }[] = [];
  const forward = (rotationDeg * Math.PI) / 180;
  const half = (spreadDeg * Math.PI) / 180 / 2;
  const rmax = radiusCells + 0.6;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const px = gx - cx + 0.5;
      const py = gy - cy + 0.5;
      const d = Math.hypot(px, py);
      if (d > rmax) continue;
      const a = Math.atan2(py, px);
      let delta = a - forward;
      while (delta > Math.PI) delta -= 2 * Math.PI;
      while (delta < -Math.PI) delta += 2 * Math.PI;
      if (Math.abs(delta) <= half) out.push({ gx, gy });
    }
  }
  return out;
}

export function MapCanvasInner({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const mapId = campaign?.roam.activeMapId;
  const map = campaign?.roam.maps.find((m) => m.id === mapId);

  const [tool, setTool] = useState<MapTool>("move");
  const [brushTile, setBrushTile] = useState(1);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 880, h: 520 });
  const panningRef = useRef(false);
  const panRef = useRef({ px: 0, py: 0, ox: 0, oy: 0 });
  const paintingRef = useRef(false);
  const stageRef = useRef<Konva.Stage | null>(null);
  const stageWrapRef = useRef<HTMLDivElement | null>(null);

  const [aoeRadiusCells, setAoeRadiusCells] = useState(2);
  const [aoeMode, setAoeMode] = useState<"circle" | "line" | "cone">("circle");
  const [aoeLineCells, setAoeLineCells] = useState(4);
  const [aoeRotationDeg, setAoeRotationDeg] = useState(0);
  const [aoeCenter, setAoeCenter] = useState<{ gx: number; gy: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    if (!map || !campaign) return;
    const el = stageWrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr?.width) return;
      setStageSize({
        w: Math.max(240, Math.floor(cr.width)),
        h: Math.max(200, Math.floor(cr.height)),
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [map?.id, campaign?.id]);

  const loadImageForMap = useCallback(
    async (m: MapData) => {
      if (m.layer.kind !== "upload") {
        setImg(null);
        return;
      }
      const blob = await loadAssetBlob(campaignId, m.layer.assetId);
      if (!blob) {
        setImg(null);
        return;
      }
      const url = URL.createObjectURL(blob);
      const image = new window.Image();
      image.onload = () => {
        setImg(image);
        URL.revokeObjectURL(url);
      };
      image.src = url;
    },
    [campaignId],
  );

  const uploadKey =
    map?.layer.kind === "upload"
      ? `${map.id}:${map.layer.assetId}`
      : "";

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- image load side effect */
    const c = useCampaignStore.getState().campaign;
    if (!c) return;
    const m = c.roam.maps.find((x) => x.id === c.roam.activeMapId);
    if (!m || m.layer.kind !== "upload") {
      setImg(null);
      return;
    }
    void loadImageForMap(m);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [uploadKey, loadImageForMap]);

  const onUpload = async (file: File | null) => {
    if (!file || !campaign || !map) return;
    const assetId = uuid();
    await saveAssetBlob(campaign.id, assetId, file);
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      updateCampaign((c) => ({
        ...c,
        roam: {
          ...c.roam,
          maps: c.roam.maps.map((m) =>
            m.id === map.id
              ? {
                  ...m,
                  layer: {
                    kind: "upload",
                    assetId,
                    width: image.width,
                    height: image.height,
                  },
                }
              : m,
          ),
        },
      }));
      setImg(image);
      URL.revokeObjectURL(url);
    };
    image.src = url;
  };

  const cell =
    map && campaign ? map.cellSize * map.zoom : 0;
  const cols =
    !map || !campaign
      ? 0
      : map.layer.kind === "draw"
        ? map.layer.cols
        : img
          ? Math.max(1, Math.ceil(img.width / map.cellSize))
          : 24;
  const rows =
    !map || !campaign
      ? 0
      : map.layer.kind === "draw"
        ? map.layer.rows
        : img
          ? Math.max(1, Math.ceil(img.height / map.cellSize))
          : 16;

  const gridW = cols * cell;
  const gridH = rows * cell;
  const drawLayer =
    map && campaign && map.layer.kind === "draw" ? map.layer : null;

  if (!map || !campaign) {
    return (
      <p className="p-4 text-sm text-muted-foreground">Select or create a map.</p>
    );
  }

  const paintTile = (gx: number, gy: number) => {
    if (map.layer.kind !== "draw" || tool !== "brush") return;
    const { cols: c, rows: r, tiles } = map.layer;
    if (gx < 0 || gy < 0 || gx >= c || gy >= r) return;
    const idx = gy * c + gx;
    const next = [...tiles];
    next[idx] = brushTile;
    updateCampaign((cc) => ({
      ...cc,
      roam: {
        ...cc.roam,
        maps: cc.roam.maps.map((m) =>
          m.id === map.id && m.layer.kind === "draw"
            ? { ...m, layer: { ...m.layer, tiles: next } }
            : m,
        ),
      },
    }));
  };

  const pointerToGrid = (st: Konva.Stage | null) => {
    if (!st) return null;
    const p = st.getPointerPosition();
    if (!p) return null;
    const lx = p.x - map.viewOffset.x;
    const ly = p.y - map.viewOffset.y;
    return { gx: Math.floor(lx / cell), gy: Math.floor(ly / cell), lx, ly };
  };

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const oldScale = map.zoom;
    const newScale =
      e.evt.deltaY > 0
        ? Math.max(0.25, oldScale - 0.05)
        : Math.min(3, oldScale + 0.05);
    updateCampaign((c) => ({
      ...c,
      roam: {
        ...c.roam,
        maps: c.roam.maps.map((m) =>
          m.id === map.id ? { ...m, zoom: newScale } : m,
        ),
      },
    }));
  };

  const endInteractions = () => {
    panningRef.current = false;
    paintingRef.current = false;
  };

  const toolButtons = (
    <>
      <Button
        size="sm"
        variant={tool === "move" ? "default" : "secondary"}
        className="h-7 text-xs"
        onClick={() => setTool("move")}
        title="Drag tokens; map stays put"
      >
        Move
      </Button>
      <Button
        size="sm"
        variant={tool === "pan" ? "default" : "secondary"}
        className="h-7 text-xs"
        onClick={() => setTool("pan")}
        title="Drag the map on empty grid"
      >
        Pan
      </Button>
      <Button
        size="sm"
        variant={tool === "brush" ? "default" : "secondary"}
        className="h-7 text-xs"
        onClick={() => setTool("brush")}
      >
        Terrain brush
      </Button>
      <Button
        size="sm"
        variant={tool === "aoe" ? "default" : "secondary"}
        className="h-7 text-xs"
        onClick={() => setTool("aoe")}
        title="Place templates; click grid for origin"
      >
        AOE
      </Button>
    </>
  );

  const aoeControls =
    tool === "aoe" ? (
      <>
        <span className="text-xs text-muted-foreground">Shape</span>
        <select
          className="h-7 rounded border border-border bg-card px-1 text-xs"
          value={aoeMode}
          onChange={(e) =>
            setAoeMode(e.target.value as "circle" | "line" | "cone")
          }
        >
          <option value="circle">Circle</option>
          <option value="line">Line</option>
          <option value="cone">Cone</option>
        </select>
        {aoeMode === "circle" && (
          <>
            <span className="text-xs text-muted-foreground">Radius</span>
            <input
              type="number"
              min={1}
              max={50}
              className="h-7 w-12 rounded border border-border bg-card px-1 text-xs"
              value={aoeRadiusCells}
              onChange={(e) =>
                setAoeRadiusCells(
                  Math.max(
                    1,
                    Math.min(50, parseInt(e.target.value, 10) || 1),
                  ),
                )
              }
            />
          </>
        )}
        {aoeMode === "line" && (
          <>
            <span className="text-xs text-muted-foreground">Length</span>
            <input
              type="number"
              min={1}
              max={50}
              className="h-7 w-12 rounded border border-border bg-card px-1 text-xs"
              value={aoeLineCells}
              onChange={(e) =>
                setAoeLineCells(
                  Math.max(
                    1,
                    Math.min(50, parseInt(e.target.value, 10) || 1),
                  ),
                )
              }
            />
          </>
        )}
        {aoeMode === "cone" && (
          <>
            <span className="text-xs text-muted-foreground">Reach</span>
            <input
              type="number"
              min={1}
              max={50}
              className="h-7 w-12 rounded border border-border bg-card px-1 text-xs"
              value={aoeRadiusCells}
              onChange={(e) =>
                setAoeRadiusCells(
                  Math.max(
                    1,
                    Math.min(50, parseInt(e.target.value, 10) || 1),
                  ),
                )
              }
            />
          </>
        )}
        {(aoeMode === "line" || aoeMode === "cone") && (
          <>
            <span className="text-xs text-muted-foreground">°</span>
            <input
              type="number"
              title="Rotation in degrees (line / cone)"
              min={0}
              max={359}
              className="h-7 w-12 rounded border border-border bg-card px-1 text-xs"
              value={aoeRotationDeg}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10) || 0;
                setAoeRotationDeg(((v % 360) + 360) % 360);
              }}
            />
          </>
        )}
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={() => setAoeCenter(null)}
        >
          Clear AOE
        </Button>
      </>
    ) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-2">
      <div className="flex flex-wrap items-center gap-2">
        {toolButtons}
        <label className="cursor-pointer rounded border border-border bg-secondary px-2 py-1 text-xs hover:bg-secondary/80">
          Upload image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void onUpload(e.target.files?.[0] ?? null)}
          />
        </label>
        {tool === "brush" && (
          <>
            <span className="text-xs text-muted-foreground">Tile</span>
            <select
              className="h-7 rounded border border-border bg-card px-1 text-xs"
              value={brushTile}
              onChange={(e) => setBrushTile(Number(e.target.value))}
            >
              <option value={0}>Floor</option>
              <option value={1}>Grass</option>
              <option value={2}>Water</option>
              <option value={3}>Stone</option>
              <option value={4}>Wall</option>
            </select>
          </>
        )}
        {aoeControls}
        <Button
          size="sm"
          variant="secondary"
          className="h-7 text-xs"
          onClick={() =>
            updateCampaign((c) => ({
              ...c,
              roam: {
                ...c.roam,
                maps: c.roam.maps.map((m) =>
                  m.id === map.id
                    ? { ...m, grid: m.grid === "square" ? "hex" : "square" }
                    : m,
                ),
              },
            }))
          }
        >
          Grid: {map.grid === "square" ? "Square" : "Hex"}
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Use <strong className="text-foreground/80">Move</strong> for tokens and{" "}
        <strong className="text-foreground/80">Pan</strong> to slide the map on
        the background. AOE is grid-blocky and rotatable (line/cone).
        Double-click a token to open it in Wrangle.
      </p>
      <div ref={stageWrapRef} className="min-h-0 w-full min-w-0 flex-1">
      <Stage
        ref={(node) => {
          stageRef.current = node;
        }}
        width={stageSize.w}
        height={stageSize.h}
        onWheel={handleWheel}
        draggable={false}
        onPointerMove={() => {
          const st = stageRef.current;
          if (panningRef.current && tool === "pan") {
            const p = st?.getPointerPosition();
            if (!p) return;
            const dx = p.x - panRef.current.px;
            const dy = p.y - panRef.current.py;
            updateCampaign((c) => ({
              ...c,
              roam: {
                ...c.roam,
                maps: c.roam.maps.map((m) =>
                  m.id === map.id
                    ? {
                        ...m,
                        viewOffset: {
                          x: panRef.current.ox + dx,
                          y: panRef.current.oy + dy,
                        },
                      }
                    : m,
                ),
              },
            }));
          }
        }}
        onPointerUp={endInteractions}
        onPointerLeave={endInteractions}
        onPointerDown={(e) => {
          if (tool === "pan") {
            const name = e.target.name();
            if (name !== "pan-surface") return;
            const st = e.target.getStage();
            const p = st?.getPointerPosition();
            if (!p) return;
            panRef.current = {
              px: p.x,
              py: p.y,
              ox: map.viewOffset.x,
              oy: map.viewOffset.y,
            };
            panningRef.current = true;
            return;
          }
          if (tool === "aoe") {
            const name = e.target.name();
            if (name !== "pan-surface") return;
            const st = e.target.getStage();
            const g = pointerToGrid(st);
            if (!g) return;
            if (
              g.gx >= 0 &&
              g.gy >= 0 &&
              g.gx < cols &&
              g.gy < rows
            ) {
              setAoeCenter({ gx: g.gx, gy: g.gy });
            }
          }
        }}
      >
        <Layer>
          <Group x={map.viewOffset.x} y={map.viewOffset.y}>
            <Rect
              name="pan-surface"
              width={gridW}
              height={gridH}
              fill="#111"
              listening={tool === "pan" || tool === "aoe"}
            />
            {map.layer.kind === "upload" && img && (
              <KonvaImage
                image={img}
                width={gridW}
                height={gridH}
                listening={false}
              />
            )}
            {drawLayer &&
              drawLayer.tiles.map((t, i) => {
                const gx = i % drawLayer.cols;
                const gy = Math.floor(i / drawLayer.cols);
                if (map.grid === "square") {
                  return (
                    <Rect
                      key={i}
                      x={gx * cell}
                      y={gy * cell}
                      width={cell}
                      height={cell}
                      fill={TILE_COLORS[t] ?? "#333"}
                      stroke="#1a1a1a"
                      strokeWidth={0.5}
                      listening={false}
                    />
                  );
                }
                const cx = gx * cell + cell / 2;
                const cy = gy * cell + cell / 2;
                const pts = drawHexPath(cx, cy, cell * 0.45);
                return (
                  <Line
                    key={i}
                    points={pts}
                    closed
                    fill={TILE_COLORS[t] ?? "#333"}
                    stroke="#1a1a1a"
                    strokeWidth={0.5}
                    listening={false}
                  />
                );
              })}
            {map.layer.kind === "upload" &&
              Array.from({ length: cols + 1 }, (_, i) => (
                <Line
                  key={`v${i}`}
                  points={[i * cell, 0, i * cell, gridH]}
                  stroke="#ffffff22"
                  strokeWidth={1}
                  listening={false}
                />
              ))}
            {map.layer.kind === "upload" &&
              Array.from({ length: rows + 1 }, (_, i) => (
                <Line
                  key={`h${i}`}
                  points={[0, i * cell, gridW, i * cell]}
                  stroke="#ffffff22"
                  strokeWidth={1}
                  listening={false}
                />
              ))}

            {tool === "brush" && drawLayer && (
              <Rect
                name="brush-layer"
                width={gridW}
                height={gridH}
                fill="rgba(0,0,0,0.001)"
                listening
                onPointerDown={(ev) => {
                  ev.cancelBubble = true;
                  paintingRef.current = true;
                  const st = ev.target.getStage();
                  const g = pointerToGrid(st);
                  if (g) paintTile(g.gx, g.gy);
                }}
                onPointerMove={(ev) => {
                  if (
                    paintingRef.current &&
                    ev.evt.buttons === 1
                  ) {
                    const st = ev.target.getStage();
                    const g = pointerToGrid(st);
                    if (g) paintTile(g.gx, g.gy);
                  }
                }}
              />
            )}

            {aoeCenter &&
              (
                aoeMode === "circle"
                  ? cellsInDisk(
                      aoeCenter.gx,
                      aoeCenter.gy,
                      aoeRadiusCells,
                      cols,
                      rows,
                    )
                  : aoeMode === "line"
                    ? cellsAlongRay(
                        aoeCenter.gx,
                        aoeCenter.gy,
                        aoeLineCells,
                        aoeRotationDeg,
                        cols,
                        rows,
                      )
                    : cellsInCone(
                        aoeCenter.gx,
                        aoeCenter.gy,
                        aoeRadiusCells,
                        aoeRotationDeg,
                        53,
                        cols,
                        rows,
                      )
              ).map((ac, i) => (
                <Rect
                  key={`aoe-${i}-${ac.gx}-${ac.gy}`}
                  x={ac.gx * cell}
                  y={ac.gy * cell}
                  width={cell}
                  height={cell}
                  fill="rgba(196,64,64,0.24)"
                  stroke="rgba(196,64,64,0.5)"
                  strokeWidth={1}
                  listening={false}
                />
              ))}

            {map.tokens.map((tok) => (
              <Group
                key={`${tok.id}@${tok.x},${tok.y}`}
                x={tok.x * cell + cell / 2}
                y={tok.y * cell + cell / 2}
                draggable={tool === "move"}
                onDblClick={(ev) => {
                  ev.cancelBubble = true;
                  router.push(
                    `/campaign/${campaignId}/wrangle?e=${encodeURIComponent(tok.entityId)}`,
                  );
                }}
                onMouseEnter={(ev) => {
                  const container = ev.target.getStage()?.container();
                  if (container)
                    container.style.cursor =
                      tool === "move" ? "grab" : "pointer";
                }}
                onMouseLeave={(ev) => {
                  const container = ev.target.getStage()?.container();
                  if (container) container.style.cursor = "default";
                }}
                onDragStart={(ev) => {
                  const container = ev.target.getStage()?.container();
                  if (container) container.style.cursor = "grabbing";
                  ev.cancelBubble = true;
                }}
                onDragEnd={(ev) => {
                  const container = ev.target.getStage()?.container();
                  if (container) container.style.cursor = "grab";
                  const node = ev.target;
                  const gx = Math.round((node.x() - cell / 2) / cell);
                  const gy = Math.round((node.y() - cell / 2) / cell);
                  const nx = Math.max(0, Math.min(cols - 1, gx));
                  const ny = Math.max(0, Math.min(rows - 1, gy));
                  const fx = Math.round(nx * cell + cell / 2);
                  const fy = Math.round(ny * cell + cell / 2);
                  node.position({ x: fx, y: fy });
                  node.getLayer()?.batchDraw();
                  updateCampaign((c) => ({
                    ...c,
                    roam: {
                      ...c.roam,
                      maps: c.roam.maps.map((m) =>
                        m.id === map.id
                          ? {
                              ...m,
                              tokens: m.tokens.map((t) =>
                                t.id === tok.id ? { ...t, x: nx, y: ny } : t,
                              ),
                            }
                          : m,
                      ),
                    },
                  }));
                }}
                onContextMenu={(ev) => {
                  ev.evt.preventDefault();
                  const opts = ["Poisoned", "Stunned", "Prone", "Blessed"];
                  const cur = tok.conditions[0] ?? "";
                  const ni = (opts.indexOf(cur) + 1) % (opts.length + 1);
                  const next = ni >= opts.length ? [] : [opts[ni]!];
                  updateCampaign((c) => ({
                    ...c,
                    roam: {
                      ...c.roam,
                      maps: c.roam.maps.map((m) =>
                        m.id === map.id
                          ? {
                              ...m,
                              tokens: m.tokens.map((t) =>
                                t.id === tok.id
                                  ? { ...t, conditions: next }
                                  : t,
                              ),
                            }
                          : m,
                      ),
                    },
                  }));
                }}
              >
                <Circle
                  radius={cell * 0.35}
                  fill="#3d6b9e"
                  stroke={
                    tok.conditions.length ? "#c44040" : "#e8e8e8"
                  }
                  strokeWidth={tok.conditions.length ? 4 : 2}
                />
                <Text
                  text={
                    tok.conditions[0]
                      ? `${tok.label.slice(0, 6)} · ${tok.conditions[0]}`
                      : tok.label.slice(0, 8)
                  }
                  y={cell * 0.05}
                  fontSize={10}
                  fill="#fff"
                  width={cell}
                  align="center"
                  offsetX={cell / 2}
                />
              </Group>
            ))}
          </Group>
        </Layer>
      </Stage>
      </div>
    </div>
  );
}
