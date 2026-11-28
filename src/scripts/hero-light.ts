import { gsap } from '../motion/gsap';
import { createLightDrift } from '../motion/light-drift';
import { finePointerQuery, reducedMotion } from './media';
import { createLightProgram, setLightColor } from './light-gl';
import { lightRimFragment } from './light-rim';

const vertexSource = `
  attribute vec2 rim;
  uniform vec2 size;
  uniform vec4 lens;
  uniform vec2 pointer;
  uniform float time;
  uniform float scrollPhase;
  uniform float mirror;
  uniform float leftOffset;
  varying mediump vec3 light;

  void main() {
    float t = rim.x;
    vec2 localPointer = vec2(mix(pointer.x, -pointer.x, mirror), pointer.y);
    float sweep = t * 4.3 - time * 0.94 + scrollPhase + localPointer.x * 0.36 - mirror * 1.0;
    float glint = smoothstep(-0.28, 0.94, cos(sweep));
    float flex = sin(t * 2.35 - time * 0.76);
    float fade = smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.67, 1.0, t));

    float angle = mix(0.38, 1.48, t);
    vec2 direction = vec2(cos(angle), sin(angle));
    vec2 normal = normalize(direction / lens.zw);
    float curvature = flex * 4.5 * fade;
    float span = 35.0 * (1.0 + 0.10 * glint);
    float pointerLift = dot(normal, localPointer) * 3.0 * fade;
    vec2 point = lens.xy + direction * lens.zw + normal * (rim.y * span + curvature + pointerLift);
    point.x = mix(point.x, size.x - point.x, mirror);
    point.y += leftOffset * mirror;
    gl_Position = vec4(point / size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    light = vec3(rim.y, (0.65 + 0.29 * glint) * fade * mix(1.0, 0.64, mirror), glint);
  }
`;

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
    stencil: false,
  });
  if (!gl) return;

  const program = createLightProgram(gl, vertexSource, lightRimFragment);
  const vertices = gl.createBuffer();
  if (!program || !vertices) {
    gl.deleteProgram(program ?? null);
    gl.deleteBuffer(vertices);
    return;
  }

  const segments = 56;
  const vertexCount = (segments + 1) * 2;
  const rims = new Float32Array(vertexCount * 2);
  for (let index = 0; index <= segments; index++) {
    const parameter = index / segments;
    rims.set([parameter, -1, parameter, 1], index * 4);
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, rims, gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'rim');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const size = gl.getUniformLocation(program, 'size');
  const lens = gl.getUniformLocation(program, 'lens');
  const pointer = gl.getUniformLocation(program, 'pointer');
  const time = gl.getUniformLocation(program, 'time');
  const scrollPhase = gl.getUniformLocation(program, 'scrollPhase');
  const mirror = gl.getUniformLocation(program, 'mirror');
  const leftOffset = gl.getUniformLocation(program, 'leftOffset');
  const palette = getComputedStyle(canvas);
  setLightColor(gl, program, 'paper', palette);
  setLightColor(gl, program, 'oak', palette);
  gl.uniform1f(gl.getUniformLocation(program, 'softness'), 0.72);

  return {
    resize(waves: HTMLElement, width: number, height: number) {
      const ratio = Math.min(devicePixelRatio, 1.15, 1600 / width);

      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, width, height);

      // Anchor the live bevel to the fallback ellipse.
      const edge = getComputedStyle(waves, '::before');
      const radiusX = parseFloat(edge.width) / 2;
      const radiusY = parseFloat(edge.height) / 2;
      const top = parseFloat(edge.top);
      const reflectedTop = parseFloat(getComputedStyle(waves, '::after').top);
      gl.uniform4f(lens, width - parseFloat(edge.right) - radiusX, top + radiusY, radiusX, radiusY);
      gl.uniform1f(leftOffset, reflectedTop - top);
    },
    draw(seconds: number, phase: number, x: number, y: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time, seconds);
      gl.uniform1f(scrollPhase, phase);
      gl.uniform2f(pointer, x, y);
      gl.uniform1f(mirror, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertexCount);
      gl.uniform1f(mirror, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertexCount);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
    },
  };
}

export function setupHeroLight(canvas: HTMLCanvasElement, waves: HTMLElement, hero: HTMLElement) {
  const playback = hero.querySelector('[data-gallery-playback]');
  const forcedColors = matchMedia('(forced-colors: active)');
  const pointer = matchMedia(finePointerQuery);
  const drift = createLightDrift();
  const events = new AbortController();
  const { signal } = events;
  let renderer: ReturnType<typeof createRenderer>;
  let ready = false;
  let startFrame = 0;
  let gain = 1;
  let visible = false;
  let resized = true;
  let ticking = false;
  let lastDraw = 0;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let bounds: { left: number; top: number; width: number; height: number } | undefined;
  let pendingPointer: PointerEvent | undefined;
  const staticLight = () => reducedMotion.matches || forcedColors.matches;
  const paused = () => playback?.hasAttribute('data-playback-paused');
  const idle = () => !ready || staticLight() || !visible || document.hidden || Boolean(paused()) || gain <= .002;
  const pointerMoving = () => Boolean(pendingPointer) || Math.abs(targetX - x) + Math.abs(targetY - y) > .002;

  const paint = () => {
    if (!renderer) return;
    if (resized) {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      bounds = { left: left + window.scrollX, top: top + window.scrollY, width, height };
      renderer.resize(waves, width, height);
      resized = false;
    }
    renderer.draw(drift.phase / .94, drift.scrollPhase, x, y);
    if (!waves.hasAttribute('data-wave-rendered')) waves.setAttribute('data-wave-rendered', '');
  };

  const animate = (now: number) => {
    const elapsed = now - lastDraw;
    const rate = pointer.matches ? (pointerMoving() ? 60 : 30) : 24;
    if (elapsed < 1 / rate - .001) return;
    const step = Math.min(elapsed, .065);
    lastDraw = now;
    drift.advance(step);
    if (pendingPointer && bounds) {
      const { left, top, width, height } = bounds;
      targetX = Math.max(-1, Math.min(1, (pendingPointer.pageX - left) / width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (pendingPointer.pageY - top) / height * 2 - 1));
      pendingPointer = undefined;
    }
    const blend = 1 - Math.exp(-2.5 * step);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    if (!pointerMoving()) {
      x = targetX;
      y = targetY;
    }
    paint();
    if (!drift.active && !pointerMoving()) stop();
  };

  const stop = () => {
    if (!ticking) return;
    gsap.ticker.remove(animate);
    ticking = false;
  };

  const sync = () => {
    const fixed = staticLight();
    const resting = idle();
    waves.toggleAttribute('data-wave-idle', resting);
    if (fixed) waves.removeAttribute('data-wave-rendered');
    if (resting) {
      stop();
      return;
    }
    if (waves.hasAttribute('data-wave-fallback')) return;
    renderer ??= createRenderer(canvas);
    if (!renderer) {
      waves.setAttribute('data-wave-fallback', '');
      return;
    }
    if (resized || !waves.hasAttribute('data-wave-rendered')) paint();
    if (!ticking && (drift.active || pointerMoving())) {
      lastDraw = gsap.ticker.time;
      ticking = true;
      gsap.ticker.add(animate);
    }
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
    renderer = undefined;
    resized = true;
    waves.removeAttribute('data-wave-rendered');
    waves.setAttribute('data-wave-fallback', '');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    waves.removeAttribute('data-wave-fallback');
    drift.wake();
    sync();
  }, { signal });
  hero.addEventListener('pointermove', (event) => {
    if (idle() || !renderer || !pointer.matches || event.pointerType === 'touch') return;
    pendingPointer = event;
    drift.wake();
    sync();
  }, { passive: true, signal });
  hero.addEventListener('pointerleave', () => {
    pendingPointer = undefined;
    targetX = 0;
    targetY = 0;
    sync();
  }, { signal });
  const playbackObserver = new MutationObserver(() => {
    if (!paused()) drift.wake();
    sync();
  });
  if (playback) playbackObserver.observe(playback, { attributeFilter: ['data-playback-paused'] });
  const resize = new ResizeObserver(() => {
    resized = true;
    if (visible && paused() && !staticLight()) paint();
    else sync();
  });
  resize.observe(canvas);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) drift.wake();
    sync();
  });
  intersection.observe(canvas);
  reducedMotion.addEventListener('change', sync, { signal });
  forcedColors.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });

  // Let the priority photo paint before compiling the decorative shader.
  const photo = hero.querySelector<HTMLImageElement>('.hero-media__scene img');
  const startAfterPaint = () => {
    startFrame = requestAnimationFrame(() => {
      startFrame = requestAnimationFrame(() => {
        ready = true;
        sync();
      });
    });
  };
  if (photo && !photo.complete) {
    photo.addEventListener('load', startAfterPaint, { once: true, signal });
    photo.addEventListener('error', startAfterPaint, { once: true, signal });
  } else startAfterPaint();

  return {
    setGain(value: number) {
      if (Math.abs(value - gain) < .001) return;
      const previouslyVisible = gain > .002;
      gain = value;
      waves.style.opacity = gain === 1 ? '' : gain.toFixed(3);
      if (previouslyVisible !== (gain > .002)) sync();
    },
    scroll(delta: number) {
      if (idle() || !renderer) return;
      drift.wake(delta);
      sync();
    },
    dispose() {
      stop();
      cancelAnimationFrame(startFrame);
      events.abort();
      playbackObserver.disconnect();
      resize.disconnect();
      intersection.disconnect();
      renderer?.dispose();
      waves.removeAttribute('data-wave-rendered');
      waves.removeAttribute('data-wave-idle');
      waves.removeAttribute('data-wave-fallback');
      waves.style.removeProperty('opacity');
    },
  };
}
