import React, { useEffect, useRef } from 'react';
import './index.css';

// The animated page background, ported from the ric project: a smoke plume drifting in
// from the bottom-right corner, behind the page's blocks, with small grey shards flying
// across the page over them. Two canvases, one per layer.

const SMOKE_SPAWN_PER_FRAME = 2;
const DUST_COUNT = 50;
const SMOKE_SPREAD = -2;
const SMOKE_ANGLE = 1;
const SMOKE_OPACITY = 0.03;
// A neutral mid grey: darkens the light theme and lightens the dark one alike.
const SMOKE_GREY = 128;
const SMOKE_SPEED = 1;
const SMOKE_SIZE = 1.5;
const SMOKE_GROWTH = 1.001;
const SMOKE_FADE = 0.08;
const DUST_MIN_SPEED = 1;
const DUST_MAX_SPEED = 5;
const DUST_MIN_SIZE = 1;
const DUST_MAX_SIZE = 3;
// Speeds above are per frame at 60fps; `step` scales them to the real frame time so the
// animation runs at the same pace on a 120Hz display.
const FRAME_MS = 1000 / 60;
// The page's phone layout (see App.css), which shows none of this: busy enough.
const PHONE_QUERY = '(max-width: 600px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
// The smoke is a soft, near-transparent haze of ~2000 overlapping circles, by far the
// costliest thing to paint. Drawn at half resolution and scaled up by CSS it looks the
// same, at a quarter of the pixels to fill.
const SMOKE_SCALE = 0.5;
// When another window has focus (the page may still be on screen beside it), or after this
// long with no mouse, keyboard, touch or scroll input, nobody is really watching, so the
// animation drops to IDLE_FPS. Speeds scale with frame time, so it keeps the same pace, only
// in fewer steps; focus or any input brings it straight back to full rate.
const IDLE_AFTER_MS = 30_000;
const IDLE_FPS = 15;
const ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'];

export type DustMode = 'off' | 'paused' | 'idle' | 'active';

export interface DustState {
  reducedMotion: boolean;
  phone: boolean;
  hidden: boolean;
  focused: boolean;
  idle: boolean;
}

/**
 * What the animation should be doing right now:
 * - off: nothing to show (reduced motion, or the phone layout), canvases cleared;
 * - paused: no frames at all (a hidden tab: nothing on screen to update);
 * - idle: running at IDLE_FPS (another window has focus, or no input for a while);
 * - active: every display frame.
 */
export function dustMode(state: DustState): DustMode {
  if (state.reducedMotion || state.phone) return 'off';
  if (state.hidden) return 'paused';
  return state.idle || !state.focused ? 'idle' : 'active';
}

interface Smoke {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
}

interface Shard {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  color: string;
  // Built once around (0, 0) and drawn translated, so a frame allocates nothing.
  path: Path2D;
}

function newSmoke(width: number, height: number): Smoke {
  const angle = Math.random() * SMOKE_ANGLE - SMOKE_ANGLE / 2;
  const speed = SMOKE_SPREAD * SMOKE_SPEED * (Math.random() * 0.5 + 0.75);
  return {
    x: width + 100,
    y: height - 50,
    size: (Math.random() * 20 + 10) * SMOKE_SIZE,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    opacity: (Math.random() * 0.5 + 0.5) * SMOKE_OPACITY,
  };
}

// A rectangle, pentagon or hexagon with slightly uneven sides.
function shardVertices(size: number): { x: number; y: number }[] {
  const sides = [4, 5, 6][Math.floor(Math.random() * 3)];
  if (sides === 4) {
    const w = (size * (Math.random() * 0.5 + 0.75)) / 2;
    const h = (size * (Math.random() * 0.5 + 0.75)) / 2;
    return [
      { x: -w, y: -h },
      { x: w, y: -h },
      { x: w, y: h },
      { x: -w, y: h },
    ];
  }
  const angle = (Math.PI * 2) / sides;
  return Array.from({ length: sides }, (_, i) => {
    const radius = size * (Math.random() * 0.5 + 0.75);
    return { x: radius * Math.cos(angle * i), y: radius * Math.sin(angle * i) };
  });
}

function shardPath(vertices: { x: number; y: number }[]): Path2D {
  const path = new Path2D();
  path.moveTo(vertices[0].x, vertices[0].y);
  for (let i = 1; i < vertices.length; i++) path.lineTo(vertices[i].x, vertices[i].y);
  path.closePath();
  return path;
}

function newShard(width: number, height: number): Shard {
  const size = Math.random() * (DUST_MAX_SIZE - DUST_MIN_SIZE) + DUST_MIN_SIZE;
  const speed = () =>
    (Math.random() * (DUST_MAX_SPEED - DUST_MIN_SPEED) + DUST_MIN_SPEED) * (size / DUST_MAX_SIZE);
  const grey = Math.floor(Math.random() * 256);
  return {
    x: Math.random() * width + width,
    y: Math.random() * height,
    size,
    speedX: -speed(),
    // Most shards also drift upwards; the rest fly level.
    speedY: Math.random() < 0.8 ? -speed() : 0,
    color: `rgba(${grey}, ${grey}, ${grey}, 0.8)`,
    path: shardPath(shardVertices(size)),
  };
}

export function Dust() {
  const smokeRef = useRef<HTMLCanvasElement>(null);
  const shardsRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = smokeRef.current;
    const ctx = canvas?.getContext('2d');
    const shardsCanvas = shardsRef.current;
    const shardsCtx = shardsCanvas?.getContext('2d');
    if (!canvas || !ctx || !shardsCanvas || !shardsCtx) return undefined;

    // Simulation space is the viewport in CSS pixels; the smoke canvas backs it at
    // SMOKE_SCALE and draws through a matching transform.
    let width = 0;
    let height = 0;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.ceil(width * SMOKE_SCALE);
      canvas.height = Math.ceil(height * SMOKE_SCALE);
      shardsCanvas.width = width;
      shardsCanvas.height = height;
      // Resizing a canvas resets its state.
      ctx.setTransform(SMOKE_SCALE, 0, 0, SMOKE_SCALE, 0, 0);
      ctx.fillStyle = `rgb(${SMOKE_GREY}, ${SMOKE_GREY}, ${SMOKE_GREY})`;
      // A paused or idle frame must not sit there half-cleared after a resize.
      if (mode !== 'active') draw(0);
    };

    // No initial batch: it all started at the same spot as one dense puff, so the
    // plume builds up from the steady spawn instead.
    const smoke: Smoke[] = [];
    let shards: Shard[] = [];
    let toSpawn = 0;
    let last = 0;
    let frame = 0;
    let mode: DustMode = 'off';
    let lastInput = performance.now();
    let idleTimer = 0;

    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    const phone = window.matchMedia(PHONE_QUERY);

    const clear = () => {
      ctx.clearRect(0, 0, width, height);
      shardsCtx.clearRect(0, 0, width, height);
    };

    // Advances everything by `step` 60fps-frames and paints the result.
    const draw = (step: number) => {
      clear();

      let kept = 0;
      for (const p of smoke) {
        p.x += p.speedX * step;
        p.y += p.speedY * step;
        p.size *= SMOKE_GROWTH ** step;
        p.opacity -= 0.01 * SMOKE_OPACITY * SMOKE_FADE * step;
        // Faded out, or carried past the left or top edge: dropped, compacting in place.
        if (p.opacity <= 0 || p.x + p.size <= 0 || p.y + p.size <= 0) continue;
        smoke[kept++] = p;
        ctx.globalAlpha = p.opacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      smoke.length = kept;
      ctx.globalAlpha = 1;
      toSpawn += SMOKE_SPAWN_PER_FRAME * step;
      for (; toSpawn >= 1; toSpawn--) smoke.push(newSmoke(width, height));

      for (const s of shards) {
        s.x += s.speedX * step;
        s.y += s.speedY * step;
        if (s.x + s.size < 0) {
          s.x = width + s.size;
          s.y = Math.random() * height;
        }
        shardsCtx.setTransform(1, 0, 0, 1, s.x, s.y);
        shardsCtx.fillStyle = s.color;
        shardsCtx.fill(s.path);
      }
      shardsCtx.setTransform(1, 0, 0, 1, 0, 0);
    };

    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      const elapsed = now - last;
      // Idle: skip display frames until a 1/IDLE_FPS interval has passed (with a little
      // slack, so a 60Hz frame landing a hair early isn't skipped for a whole extra one).
      if (mode === 'idle' && elapsed < 1000 / IDLE_FPS - 2) return;
      // Capped so an odd long frame doesn't jump everything at once.
      const step = Math.min(elapsed / FRAME_MS, 3);
      last = now;
      draw(step);
    };

    const update = () => {
      const next = dustMode({
        reducedMotion: reducedMotion.matches,
        phone: phone.matches,
        hidden: document.visibilityState === 'hidden',
        focused: document.hasFocus(),
        idle: performance.now() - lastInput >= IDLE_AFTER_MS,
      });
      if (next === mode) return;
      const wasRunning = mode === 'active' || mode === 'idle';
      const running = next === 'active' || next === 'idle';
      mode = next;
      if (running && !wasRunning) {
        // Resume from where it stopped, without a catch-up jump.
        last = performance.now();
        frame = requestAnimationFrame(animate);
      } else if (!running && wasRunning) {
        cancelAnimationFrame(frame);
      }
      if (next === 'off') clear();
    };

    // Idle detection without per-event timers: input only stamps the time, and a single
    // timer checks it, rescheduling itself for when idleness could next begin.
    const checkIdle = () => {
      const left = IDLE_AFTER_MS - (performance.now() - lastInput);
      idleTimer = window.setTimeout(checkIdle, Math.max(left, 1000));
      update();
    };
    const onInput = () => {
      lastInput = performance.now();
      if (mode === 'idle') update();
    };

    resize();
    shards = Array.from({ length: DUST_COUNT }, () => newShard(width, height));
    update();
    idleTimer = window.setTimeout(checkIdle, IDLE_AFTER_MS);

    window.addEventListener('resize', resize);
    window.addEventListener('focus', update);
    window.addEventListener('blur', update);
    document.addEventListener('visibilitychange', update);
    reducedMotion.addEventListener('change', update);
    phone.addEventListener('change', update);
    for (const type of ACTIVITY_EVENTS) {
      window.addEventListener(type, onInput, { passive: true, capture: true });
    }

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idleTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('focus', update);
      window.removeEventListener('blur', update);
      document.removeEventListener('visibilitychange', update);
      reducedMotion.removeEventListener('change', update);
      phone.removeEventListener('change', update);
      for (const type of ACTIVITY_EVENTS) {
        window.removeEventListener(type, onInput, { capture: true });
      }
    };
  }, []);

  return (
    <>
      <canvas ref={smokeRef} className="ak-dust ak-dust-smoke" aria-hidden="true" />
      <canvas ref={shardsRef} className="ak-dust ak-dust-shards" aria-hidden="true" />
    </>
  );
}
