export interface GlassCurve {
  view: readonly [width: number, height: number];
  ellipse: readonly [x: number, y: number, radiusX: number, radiusY: number];
  angles: readonly [start: number, end: number];
  breadth: number;
  strength: number;
  loop?: true;
}

export const glassCurves = {
  ring: { view: [96, 96], ellipse: [48, 48, 35, 35], angles: [-2.72, Math.PI * 2 - 2.72], breadth: 17, strength: .86, loop: true },
  vertical: { view: [26, 148], ellipse: [66, 74, 56, 117], angles: [2.57, 3.71], breadth: 16, strength: .96 },
  story: { view: [480, 60], ellipse: [240, -84, 245, 126], angles: [2.32, .82], breadth: 21, strength: 1 },
  arch: { view: [260, 60], ellipse: [128, 99, 121, 81], angles: [3.66, 5.81], breadth: 21, strength: .88 },
  sweep: { view: [272, 44], ellipse: [150, -51, 156, 81], angles: [2.3, .79], breadth: 20, strength: .88 },
} as const satisfies Record<string, GlassCurve>;

export type GlassCurveName = keyof typeof glassCurves;
