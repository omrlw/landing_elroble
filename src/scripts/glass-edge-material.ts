// Shared by the hero ribbons and the decorative outlines.
export const glassEdgeLighting = `
  float glassEdgeAlpha(float offset, float intensity, float glint) {
    float rim = 1.0 - smoothstep(0.012, 0.087, abs(offset));
    float bevel = 1.0 - smoothstep(0.012, 0.09, abs(offset + 0.22));
    float wash = smoothstep(-1.0, -0.28, offset) * (1.0 - smoothstep(-0.17, 0.06, offset));
    return min(0.95, intensity * (rim * 0.85 + bevel * glint * 0.30 + wash * 0.28));
  }
`;
