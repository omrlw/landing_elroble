type Point = readonly [x: number, y: number];

interface GlassCurve {
  view: readonly [width: number, height: number];
  points: readonly [start: Point, handleA: Point, handleB: Point, end: Point];
  breadth: number;
  strength: number;
  direction: 1 | -1;
  tone: 'cream' | 'forest';
}

export const glassCurves = {
  'story-entrance': {
    view: [720, 256], points: [[-135, 88], [76, 324], [490, 181], [431, -186]],
    breadth: 47, strength: .98, direction: 1, tone: 'cream',
  },
  'story-garden': {
    view: [570, 520], points: [[103, -96], [605, -28], [702, 347], [261, 542]],
    breadth: 44, strength: .94, direction: 1, tone: 'cream',
  },
  approach: {
    view: [440, 236], points: [[169, -45], [178, 52], [280, 135], [468, 155]],
    breadth: 44, strength: .34, direction: 1, tone: 'forest',
  },
  testimonials: {
    view: [460, 224], points: [[156, -42], [184, 58], [296, 134], [486, 148]],
    breadth: 44, strength: .36, direction: 1, tone: 'forest',
  },
  faq: {
    view: [400, 160], points: [[34, 39], [123, 131], [319, 129], [428, 22]],
    breadth: 34, strength: .69, direction: -1, tone: 'cream',
  },
} as const satisfies Record<string, GlassCurve>;

export type GlassCurveName = keyof typeof glassCurves;
