import gsap from 'gsap';
import { playbackChangeEvent } from './autoplay';
import { finePointer, forcedColors, reducedMotion } from './media';

const vertexShader = `
  attribute vec3 edge;
  uniform vec2 size;
  uniform vec4 ellipse;
  uniform float leftOffset;
  uniform float time;
  uniform vec2 pointer;
  varying mediump vec3 light;

  void main() {
    float t = edge.x;
    float mirror = edge.z;
    float angle = mix(0.36, 1.66, t);
    vec2 direction = vec2(cos(angle), sin(angle));
    vec2 normal = normalize(direction / ellipse.zw);
    vec2 localPointer = vec2(mix(pointer.x, -pointer.x, mirror), pointer.y);
    float pulse = 0.5 + 0.5 * sin(time * 0.68 - 0.56 + pointer.x * 0.28);
    float focus = mix(0.82 - 0.54 * pulse, 0.37 + 0.31 * pulse, mirror);
    float glint = 1.0 - smoothstep(0.05, 0.36, abs(t - focus));
    float fade = smoothstep(0.0, 0.13, t) * (1.0 - smoothstep(0.69, 1.0, t));
    float swell = 5.0 * sin(time * 0.56 + t * 1.4) + 5.0 * dot(normal, localPointer);
    vec2 point = ellipse.xy + direction * ellipse.zw + normal * (edge.y * 36.0 + swell);
    point.x = mix(point.x, size.x - point.x, mirror);
    point.y += leftOffset * mirror;
    gl_Position = vec4(point / size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    light = vec3(edge.y, (0.60 + 0.35 * glint) * fade * mix(1.0, 0.68, mirror), glint);
  }
`;

const fragmentShader = `
  precision mediump float;
  varying mediump vec3 light;
  uniform vec3 paper;
  uniform vec3 oak;

  void main() {
    float offset = light.x;
    float rim = 1.0 - smoothstep(0.012, 0.087, abs(offset));
    float bevel = 1.0 - smoothstep(0.012, 0.09, abs(offset + 0.22));
    float wash = smoothstep(-1.0, -0.28, offset) * (1.0 - smoothstep(-0.17, 0.06, offset));
    float shadow = smoothstep(0.05, 0.24, offset) * (1.0 - smoothstep(0.26, 0.88, offset));
    float alpha = min(0.95, light.y * (rim * 0.85 + bevel * light.z * 0.30 + wash * 0.28));
    float undertone = shadow * light.y * 0.034 * (1.0 - alpha);
    gl_FragColor = vec4(paper * alpha + oak * undertone, alpha + undertone);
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
  const time = gl.getUniformLocation(program, 'time');
  const pointer = gl.getUniformLocation(program, 'pointer');
  const palette = getComputedStyle(canvas);
  for (const name of ['paper', 'oak']) {
    const tint = parseInt(palette.getPropertyValue(`--color-${name}`).trim().slice(1), 16);
    gl.uniform3f(gl.getUniformLocation(program, name), ((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255);
  }

  return {
    resize(layer: HTMLElement, width: number, height: number) {
      const ratio = Math.min(devicePixelRatio, finePointer.matches ? 1.2 : 1, 1600 / width);
      const backingWidth = Math.round(width * ratio);
      const backingHeight = Math.round(height * ratio);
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
      gl.uniform1f(time, phase);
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
  const gallery = hero.querySelector('#hero-gallery-photos');
  let renderer: ReturnType<typeof createRenderer>;
  let visible = false;
  let resized = true;
  let ticking = false;
  let lastFrame = 0;
  let remaining = 0;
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
    if (!available()) { stop(); return; }
    const interval = finePointer.matches ? 1 / 30 : 1 / 24;
    if (now - lastFrame < interval - 0.001) return;
    const step = Math.min(now - lastFrame, 0.065);
    lastFrame = now;
    remaining = Math.max(0, remaining - step);
    phase += step * Math.min(1, remaining + 0.25);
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
    if (remaining === 0) stop();
  };

  const wake = (duration: number) => {
    if (!available() || layer.hasAttribute('data-light-fallback')) return;
    renderer ??= createRenderer(canvas);
    if (!renderer) {
      layer.setAttribute('data-light-fallback', '');
      return;
    }
    remaining = Math.max(remaining, duration);
    if (resized || !layer.hasAttribute('data-light-live')) paint();
    if (ticking) return;
    lastFrame = gsap.ticker.time;
    ticking = true;
    gsap.ticker.add(tick);
  };

  const sync = () => {
    layer.toggleAttribute('data-light-paused', !available());
    if (fixed()) layer.removeAttribute('data-light-live');
    if (available()) wake(4.6);
    else stop();
  };
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(() => {
    resized = true;
    if (visible && !fixed() && !ticking) paint();
  });
  const photos = new MutationObserver((entries) => {
    if (entries.some(({ target }) => target instanceof HTMLElement && target.dataset.photoState === 'active')) wake(3.2);
  });
  if (gallery) photos.observe(gallery, { subtree: true, attributeFilter: ['data-photo-state'] });
  visibility.observe(canvas);
  resize.observe(canvas);

  hero.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType === 'touch' || !available()) return;
    cursor = event;
    wake(0.85);
  }, { passive: true, signal });
  hero.addEventListener('pointerleave', () => {
    cursor = undefined;
    targetX = targetY = 0;
    wake(0.85);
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
  document.addEventListener('visibilitychange', sync, { signal });
  reducedMotion.addEventListener('change', sync, { signal });
  forcedColors.addEventListener('change', sync, { signal });
  signal.addEventListener('abort', () => {
    stop();
    visibility.disconnect();
    resize.disconnect();
    photos.disconnect();
    renderer?.dispose();
    layer.removeAttribute('data-light-live');
    layer.removeAttribute('data-light-fallback');
    layer.removeAttribute('data-light-paused');
  }, { once: true });
}
