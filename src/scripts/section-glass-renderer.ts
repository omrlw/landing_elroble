import { glassCurves, type GlassCurve, type GlassCurveName } from '../config/glass-curves';
import { glassEdgeLighting } from './glass-edge-material';

const vertexSource = `
  attribute vec2 edge;
  uniform vec2 view;
  uniform vec2 frame;
  uniform vec4 ellipse;
  uniform vec2 angles;
  uniform vec4 style;
  uniform vec2 motion;
  varying mediump vec3 light;

  void main() {
    float t = edge.x;
    float angle = mix(angles.x, angles.y, t);
    vec2 direction = vec2(cos(angle), sin(angle));
    vec2 normal = normalize(direction / ellipse.zw);
    float phase = motion.x;
    float progress = motion.y;
    float loop = style.z;
    float travel = mix(0.08, 0.94, phase);
    float distanceToSweep = abs(t - travel);
    distanceToSweep = mix(distanceToSweep, min(distanceToSweep, 1.0 - distanceToSweep), loop);
    float sweep = 1.0 - smoothstep(0.025, 0.215, distanceToSweep);
    float chapterLight = 1.0 - smoothstep(0.025, 0.22, abs(t - mix(0.13, 0.87, progress)));
    float glint = mix(sweep, max(chapterLight, sweep * (1.0 - phase)), style.w);
    float taper = smoothstep(0.0, 0.19, t) * (1.0 - smoothstep(0.76, 1.0, t));
    float fade = mix(taper, 0.84 + 0.13 * cos(angle + 0.4), loop);
    float swell = sin(phase * 6.283 + t * 1.4 - progress * 4.0) * (1.0 - loop);
    vec2 point = ellipse.xy + direction * ellipse.zw + normal * (edge.y * style.x + swell * 4.5);
    gl_Position = vec4((point - view * 0.5) / frame * vec2(2.0, -2.0), 0.0, 1.0);
    light = vec3(edge.y, fade * style.y, glint);
  }
`;

const fragmentSource = `
  precision mediump float;
  varying mediump vec3 light;
  uniform vec3 contour;

  ${glassEdgeLighting}

  void main() {
    float rim = 1.0 - smoothstep(0.043, 0.172, abs(light.x - 0.095));
    float ridge = rim * light.y * (0.76 - light.z * 0.31);
    float sheen = glassEdgeAlpha(light.x + 0.11, light.y, light.z) * (0.42 + light.z * 0.58);
    float under = ridge * (1.0 - sheen);
    gl_FragColor = vec4(contour * under + vec3(sheen), under + sheen);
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
  const segments = 64;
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
  const ellipse = gl.getUniformLocation(program, 'ellipse');
  const angles = gl.getUniformLocation(program, 'angles');
  const style = gl.getUniformLocation(program, 'style');
  const motion = gl.getUniformLocation(program, 'motion');
  const tint = Number.parseInt(getComputedStyle(canvas.ownerDocument.documentElement)
    .getPropertyValue('--color-glass-contour').trim().slice(1), 16);
  gl.uniform3f(gl.getUniformLocation(program, 'contour'),
    ((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255);

  return {
    resize(width: number, height: number, pixelRatio: number, name: GlassCurveName) {
      const ratio = Math.min(pixelRatio, 384 / Math.max(width, height));
      const backingWidth = Math.max(1, Math.round(width * ratio));
      const backingHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;
      gl.viewport(0, 0, backingWidth, backingHeight);
      const curve: GlassCurve = glassCurves[name];
      const scale = Math.min(width / curve.view[0], height / curve.view[1]);
      gl.uniform2f(view, ...curve.view);
      gl.uniform2f(frame, width / scale, height / scale);
      gl.uniform4f(ellipse, ...curve.ellipse);
      gl.uniform2f(angles, ...curve.angles);
      gl.uniform4f(style, curve.breadth, curve.strength, Number(curve.loop === true), Number(name === 'story'));
    },
    draw(time: number, storyProgress: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(motion, time, storyProgress);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertices.length / 2);
    },
    dispose,
  };
}
