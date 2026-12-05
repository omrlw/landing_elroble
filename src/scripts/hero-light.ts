import gsap from 'gsap';
import { playbackChangeEvent } from './autoplay';
import { glassHighlightFlow, glassOptics, setGlassColor } from './glass-edge-material';
import { finePointer, forcedColors, reducedMotion } from './media';

const vertexShader = `
  attribute vec3 edge;
  uniform vec2 size;
  uniform vec4 ellipse;
  uniform float leftOffset;
  uniform float phase;
  uniform vec2 pointer;
  varying mediump vec3 light;
  varying mediump vec2 surface;
  varying mediump vec2 surfaceNormal;
  varying mediump vec2 lightSource;

  ${glassHighlightFlow}

  void main() {
    float t = edge.x;
    float mirror = edge.z;
    float angle = mix(0.36, 1.66, t);
    vec2 direction = vec2(cos(angle), sin(angle));
    vec2 normal = normalize(direction / ellipse.zw);
    vec2 localPointer = vec2(mix(pointer.x, -pointer.x, mirror), pointer.y);
    float glint = glassGlint(t, phase + mix(0.15, 0.54, mirror));
    float fade = smoothstep(0.0, 0.13, t) * (1.0 - smoothstep(0.69, 1.0, t));
    float swell = 2.6 * dot(normal, localPointer);
    vec2 point = ellipse.xy + direction * ellipse.zw + normal * (edge.y * 36.0 + swell);
    point.x = mix(point.x, size.x - point.x, mirror);
    point.y += leftOffset * mirror;
    gl_Position = vec4(point / size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    light = vec3(edge.y, (0.63 + 0.35 * glint) * fade * mix(1.0, 0.68, mirror), glint);
    surface = point / size;
    surfaceNormal = vec2(mix(normal.x, -normal.x, mirror), normal.y);
    lightSource = vec2(-0.15, 0.1) + pointer * 0.55;
  }
`;

const fragmentShader = `
  precision mediump float;
  varying mediump vec3 light;
  varying mediump vec2 surface;
  varying mediump vec2 surfaceNormal;
  varying mediump vec2 lightSource;
  uniform vec3 paper;
  uniform vec3 honey;

  ${glassOptics}

  void main() {
    gl_FragColor = shadeGlass(light, surface, surfaceNormal, lightSource, paper, honey, 0.62);
  }
`;

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!program || !buffer) {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    return;
  }
  const dispose = () => {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) { dispose(); return; }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { dispose(); return; }

  const segments = 48;
  const vertices: number[] = [];
  for (const mirror of [0, 1]) {
    // Repeated endpoints join the strips without drawing triangles between them.
    if (mirror) vertices.push(1, 1, 0, 0, -1, 1);
    for (let index = 0; index <= segments; index++) {
      const t = index / segments;
      vertices.push(t, -1, mirror, t, 1, mirror);
    }
  }
  const vertexCount = vertices.length / 3;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const edge = gl.getAttribLocation(program, 'edge');
  gl.enableVertexAttribArray(edge);
  gl.vertexAttribPointer(edge, 3, gl.FLOAT, false, 0, 0);

  const size = gl.getUniformLocation(program, 'size');
  const ellipse = gl.getUniformLocation(program, 'ellipse');
  const leftOffset = gl.getUniformLocation(program, 'leftOffset');
  const phaseUniform = gl.getUniformLocation(program, 'phase');
  const pointer = gl.getUniformLocation(program, 'pointer');
  const palette = getComputedStyle(canvas);
  for (const name of ['paper', 'honey']) {
    setGlassColor(gl, gl.getUniformLocation(program, name), palette.getPropertyValue(`--color-${name}`));
  }

  return {
    resize(layer: HTMLElement, width: number, height: number) {
      const pixelBudget = finePointer.matches ? 270_000 : 105_000;
      const ratio = Math.min(devicePixelRatio, 1, Math.sqrt(pixelBudget / (width * height)));
      const backingWidth = Math.max(1, Math.floor(width * ratio));
      const backingHeight = Math.max(1, Math.floor(height * ratio));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const right = getComputedStyle(layer, '::before');
      const left = getComputedStyle(layer, '::after');
      const rx = parseFloat(right.width) / 2;
      const ry = parseFloat(right.height) / 2;
      const top = parseFloat(right.top);
      gl.uniform2f(size, width, height);
      gl.uniform4f(ellipse, width - parseFloat(right.right) - rx, top + ry, rx, ry);
      gl.uniform1f(leftOffset, parseFloat(left.top) - top);
    },
    draw(phase: number, x: number, y: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(phaseUniform, phase);
      gl.uniform2f(pointer, x, y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertexCount);
    },
    dispose,
  };
}

export function setupHeroLight(hero: HTMLElement, canvas: HTMLCanvasElement, signal: AbortSignal) {
  const layer = canvas.parentElement;
  if (!layer || signal.aborted) return;
  const playback = hero.querySelector('[data-gallery-playback]');
  let renderer: ReturnType<typeof createRenderer>;
  let visible = false;
  let resized = true;
  let ticking = false;
  let lastFrame = 0;
  let nextFrame = 0;
  let phase = 0;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let cursor: PointerEvent | undefined;
  const fixed = () => reducedMotion.matches || forcedColors.matches;
  const paused = () => playback?.hasAttribute('data-playback-paused');
  const available = () => visible && !fixed() && !paused() && !document.hidden;

  const paint = () => {
    if (!renderer) return;
    if (resized) {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      renderer.resize(layer, width, height);
      resized = false;
    }
    renderer.draw(phase, x, y);
    if (!layer.hasAttribute('data-light-live')) layer.setAttribute('data-light-live', '');
  };

  const stop = () => {
    if (!ticking) return;
    gsap.ticker.remove(tick);
    ticking = false;
  };

  const tick = (now: number) => {
    if (!available()) { sync(); return; }
    const interval = finePointer.matches ? 1 / 30 : 1 / 24;
    if (now + .001 < nextFrame) return;
    nextFrame = Math.max(nextFrame + interval, now + interval * .5);
    const step = Math.min(now - lastFrame, 0.065);
    lastFrame = now;
    phase = (phase + step / 9) % 1;
    if (cursor) {
      const bounds = canvas.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, (cursor.clientX - bounds.left) / bounds.width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (cursor.clientY - bounds.top) / bounds.height * 2 - 1));
      cursor = undefined;
    }
    const blend = 1 - Math.exp(-4 * step);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    paint();
  };

  const wake = () => {
    if (!available() || layer.hasAttribute('data-light-fallback')) return;
    renderer ??= createRenderer(canvas);
    if (!renderer) {
      layer.setAttribute('data-light-fallback', '');
      return;
    }
    if (resized || !layer.hasAttribute('data-light-live')) paint();
    if (ticking) return;
    lastFrame = gsap.ticker.time;
    nextFrame = lastFrame + (finePointer.matches ? 1 / 30 : 1 / 24);
    ticking = true;
    gsap.ticker.add(tick);
  };

  const sync = () => {
    layer.toggleAttribute('data-light-paused', !available());
    if (fixed()) layer.removeAttribute('data-light-live');
    if (available()) wake();
    else stop();
  };
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .12;
    sync();
  }, { threshold: .12 });
  const resize = new ResizeObserver(() => {
    resized = true;
    if (visible && !fixed() && !ticking) paint();
  });
  visibility.observe(canvas);
  resize.observe(canvas);

  hero.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType === 'touch' || !available()) return;
    cursor = event;
  }, { passive: true, signal });
  hero.addEventListener('pointerleave', () => {
    cursor = undefined;
    targetX = targetY = 0;
  }, { signal });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
    renderer = undefined;
    resized = true;
    layer.removeAttribute('data-light-live');
    layer.setAttribute('data-light-fallback', '');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    layer.removeAttribute('data-light-fallback');
    sync();
  }, { signal });
  playback?.addEventListener(playbackChangeEvent, sync, { signal });
  finePointer.addEventListener('change', () => { resized = true; }, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  reducedMotion.addEventListener('change', sync, { signal });
  forcedColors.addEventListener('change', sync, { signal });
  signal.addEventListener('abort', () => {
    stop();
    visibility.disconnect();
    resize.disconnect();
    renderer?.dispose();
    layer.removeAttribute('data-light-live');
    layer.removeAttribute('data-light-fallback');
    layer.removeAttribute('data-light-paused');
  }, { once: true });
}
