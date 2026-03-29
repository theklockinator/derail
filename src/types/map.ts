export type GridType = "square" | "hex";

export interface MapToken {
  id: string;
  entityType: "character" | "monster";
  entityId: string;
  x: number;
  y: number;
  label: string;
  conditions: string[];
}

export interface MapLayerUpload {
  kind: "upload";
  assetId: string;
  width: number;
  height: number;
}

export interface MapLayerDraw {
  kind: "draw";
  cols: number;
  rows: number;
  tiles: number[]; // tile ids per cell, row-major
}

export interface MapData {
  id: string;
  name: string;
  grid: GridType;
  cellSize: number;
  layer: MapLayerUpload | MapLayerDraw;
  tokens: MapToken[];
  fogPathsJson?: string; // simplified SVG paths or mask ref
  viewOffset: { x: number; y: number };
  zoom: number;
}
