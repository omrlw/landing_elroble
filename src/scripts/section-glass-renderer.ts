import { glassCurves, type GlassCurveName } from '../config/glass-curves';
import { glassHighlightFlow, glassOptics, setGlassColor } from './glass-edge-material';

const vertexSource = `
  attribute vec2 edge;
  uniform vec2 view;
  uniform vec2 frame;
  uniform vec2 points[4];
  uniform vec3 material;
  uniform float flowDirection;
  uniform vec2 motion;
  uniform mediump vec3 response;
  varying mediump vec3 glass;
  varying mediump vec2 surface;
  varying mediump vec2 surfaceNormal;
  varying mediump vec2 lightSource;

  ${glassHighlightFlow}

  void main() {
    float t = edge.x;
    vec2 a = mix(points[0], points[1], t);
    vec2 b = mix(points[1], points[2], t);
    vec2 c = mix(points[2], points[3], t);
    vec2 d = mix(a, b, t);
    vec2 e = mix(b, c, t);
    vec2 tangent = normalize(e - d);
    vec2 normal = vec2(-tangent.y, tangent.x);
    float path = mix(1.0 - t, t, step(0.0, flowDirection));
    float glint = glassGlint(path, motion.x + material.z);
    float fade = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.68, 1.0, t));
    vec2 point = mix(d, e, t) + normal * (edge.y * material.x * 0.91);
    gl_Position = vec4((point - view * 0.5) / frame * vec2(2.0, -2.0), 0.0, 1.0);
    glass = vec3(edge.y, fade * material.y * (0.76 + 0.24 * glint), glint);
    surface = point / view;
    surfaceNormal = normal;
    lightSource = vec2(-0.18 + max(0.0, motion.y) * 0.38, 0.14) + response.xy * 0.58 + vec2(0.0, response.z * 0.45);
  }
`;

const fragmentSource = `
  precision mediump float;
  varying mediump vec3 glass;
  varying mediump vec2 surface;
  varying mediump vec2 surfaceNormal;
  varying mediump vec2 lightSource;
  uniform vec3 rimTint;
  uniform vec3 lightTint;

  ${glassOptics}

  void main() {
    gl_FragColor = shadeGlass(glass, surface, surfaceNormal, lightSource, rimTint, lightTint, 1.0);
  }
`;

export function createSectionGlassRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;

  const program = gl.createProgram();
  const strip = gl.createBuffer();
  const dispose = () => {
    gl.deleteProgram(program);
    gl.deleteBuffer(strip);
  };
  if (!program || !strip) {
    dispose();
    return;
  }

  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) {
      dispose();
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (import.meta.env.DEV && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }

  gl.useProgram(program);
  const segments = 48;
  const vertices = new Float32Array((segments + 1) * 4);
  for (let index = 0; index <= segments; index++) {
    const t = index / segments;
    vertices.set([t, -1, t, 1], index * 4);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, strip);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const edge = gl.getAttribLocation(program, 'edge');
  gl.enableVertexAttribArray(edge);
  gl.vertexAttribPointer(edge, 2, gl.FLOAT, false, 0, 0);
  const view = gl.getUniformLocation(program, 'view');
  const frame = gl.getUniformLocation(program, 'frame');
  const points = gl.getUniformLocation(program, 'points[0]');
  const material = gl.getUniformLocation(program, 'material');
  const flowDirection = gl.getUniformLocation(program, 'flowDirection');
  const motion = gl.getUniformLocation(program, 'motion');
  const response = gl.getUniformLocation(program, 'response');
  const palette = [
    [gl.getUniformLocation(program, 'rimTint'), '--section-glass-rim'],
    [gl.getUniformLocation(program, 'lightTint'), '--section-glass-light'],
  ] as const;

  return {
    resize(target: HTMLElement, name: GlassCurveName, width: number, height: number, desktop: boolean, phaseOffset: number) {
      const pixelBudget = desktop ? 48_000 : 24_000;
      const ratio = Math.min(devicePixelRatio, 1, Math.sqrt(pixelBudget / (width * height)));
      const backingWidth = Math.max(1, Math.floor(width * ratio));
      const backingHeight = Math.max(1, Math.floor(height * ratio));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;
      gl.viewport(0, 0, backingWidth, backingHeight);
      const curve = glassCurves[name];
      const scale = Math.min(width / curve.view[0], height / curve.view[1]);
      gl.uniform2f(view, curve.view[0], curve.view[1]);
      gl.uniform2f(frame, width / scale, height / scale);
      gl.uniform2fv(points, curve.points.flat());
      gl.uniform3f(material, curve.breadth, curve.strength, phaseOffset);
      gl.uniform1f(flowDirection, curve.direction);
      const styles = getComputedStyle(target);
      for (const [uniform, property] of palette) {
        setGlassColor(gl, uniform, styles.getPropertyValue(property));
      }
    },
    draw(phase: number, storyProgress: number, x: number, y: number, scroll: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(motion, phase, storyProgress);
      gl.uniform3f(response, x, y, scroll);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertices.length / 2);
    },
    dispose,
  };
}
