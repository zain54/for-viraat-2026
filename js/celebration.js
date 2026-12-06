/**
 * celebration.js
 * ---------------------------------------------------------------------------
 * The birthday toast. The first time it plays by itself, after the fourth
 * letter is dismissed (times from CELEBRATION.timing in js/settings.js):
 *
 *   0 s     the music begins to soften; the picture can't be clicked for
 *           the moment
 *   0.8 s   the toast: a warm golden glimmer between the mugs (a point in
 *           the artwork, so it lines up at every size) with toast.mp3, and
 *           the magical chime (magic.mp3) with softly glowing motes
 *           radiating outward from the same point
 *   1.5 s   fireworks.wav, confetti in gold, cream and the characters'
 *           colours, and a few soft firework bursts around the picture
 *   2.5 s   the final letter fades in, with the celebration still going on
 *           around it (never over the paper itself)
 *   4.0 s   the music begins to come back, once the sounds have finished
 *   5.0 s   the effects have faded away
 *
 * The effects are drawn on a layer of their own that ignores the mouse; the
 * artwork itself is never changed. Once the letter is open, a second, sharp
 * copy of that layer is shown inside the letter's dimmed overlay, beneath
 * the paper, so the confetti and fireworks stay clear around it.
 *
 * Reopening the final letter from its envelope plays it again with a
 * shorter lead-in (CELEBRATION.replayTiming); the sounds are never cut
 * short. Closing the letter while it is still going (cancel()) fades the
 * effects and sounds out quickly and brings the music back, so a new one
 * can start cleanly.
 *
 * Sounds (paths, volumes) are SOUND_EFFECTS in js/settings.js; they overlap
 * freely. With reduced motion, there is only a soft glow at the mugs (no
 * moving particles), the sounds, and the letter.
 */

const TAU = Math.PI * 2;
const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const easeOut = (p) => 1 - (1 - p) ** 3;

/** Parse "#rrggbb" into [r, g, b]. */
function rgb(hex) {
  const value = parseInt(String(hex).replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Soften a colour towards a warm grey, so accents stay muted. */
function mute(hex, amount = 0.25) {
  const [r, g, b] = rgb(hex);
  const [gr, gg, gb] = [214, 204, 190];
  const mix = (a, c) => Math.round(a + (c - a) * amount);
  return `rgb(${mix(r, gr)}, ${mix(g, gg)}, ${mix(b, gb)})`;
}

/** A soft round glow, drawn once per colour. */
const sprites = new Map();
function glowSprite(color) {
  if (sprites.has(color)) return sprites.get(color);
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 252, 240, 1)');
  gradient.addColorStop(0.18, color);
  gradient.addColorStop(0.45, color.replace('rgb(', 'rgba(').replace(')', ', 0.35)'));
  gradient.addColorStop(1, color.replace('rgb(', 'rgba(').replace(')', ', 0)'));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  sprites.set(color, canvas);
  return canvas;
}

/**
 * Run the celebration once.
 *
 * @param {object} options
 * @param {object} options.settings     CELEBRATION from js/settings.js
 * @param {object} options.audio        from js/audio.js (may be null)
 * @param {Element} options.stage       the .stage element (the picture)
 * @param {object} options.artwork      ARTWORK (its pixel size)
 * @param {string[]} options.accents    the characters' accent colours
 * @param {() => void} options.onLetter open the final letter now
 * @param {Element} [options.letterLayer] the letter <dialog>: the sharp copy
 *                                         of the effects goes inside it
 * @param {boolean} [options.replay]       a repeat (shorter lead-in)
 * @returns {{ done: Promise<void>, cancel(): void }} done resolves once the
 *          effects have gone; cancel() ends it early, gently
 */
export function runCelebration({ settings, audio, stage, artwork, accents, onLetter, letterLayer, replay = false }) {
  const s = settings;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing = replay
    ? {
        toastAt: 200, fireworksAt: 800, letterAt: 1200, restoreAt: 3500, fadeOutAt: 3500, endAt: 4500,
        reducedMotionLetterAt: 500, ...s.replayTiming,
      }
    : {
        toastAt: 800, letterAt: 2500, restoreAt: 4000, fadeOutAt: 4000, endAt: 5000,
        reducedMotionLetterAt: s.reducedMotionLetterAt ?? 1300, ...s.timing,
      };
  const interrupted = { fadeMs: 400, musicRestoreMs: 1200, ...s.interrupted };
  timing.magicAt ??= timing.toastAt;
  timing.fireworksAt ??= timing.celebrateAt ?? 1500;
  const music = { duckTo: 0.33, duckMs: 800, restoreMs: 2000, maxDuckMs: 8000, ...s.music };
  const restoreAt = timing.restoreAt ?? music.restoreAfterMs ?? 4000;
  const timers = [];
  const at = (ms, fn) => timers.push(window.setTimeout(fn, Math.max(0, ms)));
  const wait = (ms) => new Promise((resolve) => at(ms, resolve));

  /* ---- sound: soften the music now, restore it after the effects ------- */

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    audio?.unduck(music.restoreMs);
  };
  audio?.duck(music.duckTo, music.duckMs);
  audio?.prepareEffects(); // normally already done when the page showed
  const sounds = [];
  const sound = (name) => {
    const playing = audio ? audio.playEffect(name).catch(() => false) : Promise.resolve(false);
    sounds.push(playing);
  };
  // From restoreAt, and only once every sound has finished.
  const lastSoundAt = Math.max(timing.toastAt, timing.magicAt, timing.fireworksAt);
  at(lastSoundAt + 50, () => {
    Promise.all([...sounds, wait(restoreAt - lastSoundAt - 50)]).then(restore);
  });
  at(music.maxDuckMs, restore); // never leave the music lowered

  const letterAt = reduced ? timing.reducedMotionLetterAt : timing.letterAt;
  at(letterAt, () => onLetter?.());

  /* ---- the drawing layer ------------------------------------------------ */

  const canvas = document.createElement('canvas');
  canvas.className = 'celebration';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // The sharp copy above the letter's dimmed overlay (beneath the paper).
  let over = null;
  function showOver() {
    if (!letterLayer?.open) return null;
    if (!over) {
      over = document.createElement('canvas');
      over.className = 'celebration celebration--over';
      over.setAttribute('aria-hidden', 'true');
      letterLayer.prepend(over);
    }
    if (over.width !== canvas.width || over.height !== canvas.height) {
      over.width = canvas.width;
      over.height = canvas.height;
    }
    return over;
  }

  /** Where the mugs meet, in screen pixels, and the picture's size. */
  function anchor() {
    const r = stage.getBoundingClientRect();
    const point = s.toastPoint || { x: 1095, y: 600 };
    return {
      x: r.left + (point.x / artwork.width) * r.width,
      y: r.top + (point.y / artwork.height) * r.height,
      rect: r,
      unit: r.width / 1000, // effects scale with the picture
    };
  }

  const gold = 'rgb(214, 172, 92)';
  const palette = (s.confetti?.colors?.length ? s.confetti.colors.map((c) => mute(c, 0)) : null) || [
    'rgb(201, 162, 79)', 'rgb(226, 201, 138)', 'rgb(240, 228, 200)', 'rgb(186, 146, 86)',
    ...accents.map((c) => mute(c, 0.22)),
  ];
  const emberColors = [gold, 'rgb(232, 206, 150)', 'rgb(246, 230, 190)']; // the toast: gold only
  const sparkColors = [...emberColors.slice(0, 2), ...accents.map((c) => mute(c, 0.12))];

  const glows = [];     // timed shapes at the mugs: glimmer, star, ring
  const particles = []; // magic motes, sparks, confetti
  const start = performance.now();
  let fade = 1;         // whole-layer fade at the end

  /* The toast: glimmer, star and ring, with the clink */
  at(timing.toastAt, () => {
    sound('toast');
    glows.push({ kind: 'glimmer', born: performance.now(), life: reduced ? 2200 : 1500 });
    if (reduced) return;
    glows.push({ kind: 'star', born: performance.now(), life: 900 });
    if (s.glimmer?.ring !== false) glows.push({ kind: 'ring', born: performance.now() + 60, life: 1000 });
  });

  /* The magic: glowing motes radiating outward, with the chime */
  at(timing.magicAt, () => {
    sound('magic');
    if (reduced) return;
    const m = s.magicParticles || {};
    const { unit } = anchor();
    const count = Math.round((m.count ?? s.embers ?? 40) * Math.min(1.2, Math.max(0.6, unit)));
    const spread = Math.max(0, m.spreadMs ?? 1400);
    const speedScale = Math.max(0, m.speed ?? 1) * Math.max(0.6, unit);
    const sizeScale = Math.max(0.2, m.size ?? 1) * Math.max(0.7, unit);
    const now = performance.now();
    for (let i = 0; i < count; i++) {
      // Released in a quick first wave, then more gently as the chime rings.
      const delay = i < count * 0.4 ? random(0, 120) : random(120, spread);
      const angle = random(0, TAU);
      const speed = random(70, 190) * speedScale * (delay < 120 ? 1.2 : 1);
      particles.push({
        kind: 'mote', x: null, y: null, // set from the mugs when released
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.85 - 14,
        drag: 0.8, gravity: -16, size: random(7, 15) * sizeScale,
        twinkle: random(0.006, 0.014), phase: random(0, TAU),
        color: pick(emberColors), born: now + delay, life: random(2000, 2900),
      });
    }
  });

  /* Stage 3: confetti and fireworks */
  function burst(cx, cy, scale) {
    const color = pick(sparkColors);
    const sparks = s.fireworks?.sparks ?? 34;
    glows.push({ kind: 'flash', x: cx, y: cy, born: performance.now(), life: 650, scale });
    for (let i = 0; i < sparks; i++) {
      const angle = (i / sparks) * TAU + random(-0.08, 0.08);
      const speed = random(70, 150) * scale;
      particles.push({
        kind: 'spark', x: cx, y: cy, px: cx, py: cy,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        drag: 1.1, gravity: 46, size: random(3.5, 6) * scale,
        color: Math.random() < 0.7 ? color : pick(sparkColors),
        born: performance.now(), life: random(1100, 1700),
      });
    }
  }

  /** Burst positions in the space around the picture. */
  function burstPoints(count) {
    const { rect } = anchor();
    const side = Math.min(rect.left, width - rect.right);
    const points = [];
    if (side > 130) {
      const xs = [rect.left / 2, width - (width - rect.right) / 2];
      const ys = [rect.top + rect.height * 0.22, rect.top + rect.height * 0.62];
      [[0, 0], [1, 0], [0, 1], [1, 1], [0, 0], [1, 1]].forEach(([i, j], n) => {
        points.push([xs[i] + random(-side * 0.15, side * 0.15), ys[j] + random(-30, 30) + (n > 3 ? -60 : 0)]);
      });
    } else {
      // Narrow screens: above and below the picture.
      const above = Math.max(70, rect.top * 0.5);
      const below = Math.min(height - 70, rect.bottom + (height - rect.bottom) * 0.45);
      points.push([width * 0.25, above], [width * 0.75, above + 25], [width * 0.3, below], [width * 0.72, below - 20]);
    }
    return points.slice(0, count);
  }

  at(timing.fireworksAt, () => {
    sound('fireworks');
    if (reduced) return;
    {
      const { x, y, unit, rect } = anchor();
      const area = (width * height) / (1440 * 900);
      const total = Math.round((s.confetti?.count ?? 110) * Math.min(1.3, Math.max(0.5, area)));
      // A pop of confetti from the mugs, then a gentle fall from above.
      const fromMugs = Math.round(total * 0.4);
      for (let i = 0; i < total; i++) {
        const pop = i < fromMugs;
        const angle = pop ? -Math.PI / 2 + random(-1.15, 1.15) : 0;
        const speed = pop ? random(320, 620) * Math.max(0.65, Math.min(1.2, unit)) : 0;
        particles.push({
          kind: 'confetti',
          x: pop ? x + random(-10, 10) : random(-20, width + 20),
          y: pop ? y : random(-height * 0.35, -10) + Math.min(0, rect.top - 40),
          vx: pop ? Math.cos(angle) * speed : random(-30, 30),
          vy: pop ? Math.sin(angle) * speed : random(40, 110),
          drag: pop ? 1.5 : 0.4, gravity: pop ? 300 : 70,
          w: random(6, 11), h: random(3.5, 6),
          shape: Math.random() < 0.2 ? 'dot' : 'rect',
          spin: random(-6, 6), angle: random(0, TAU), flip: random(0, TAU), flipSpeed: random(5, 11),
          sway: random(12, 30), swayRate: random(1, 2.2),
          color: pick(palette),
          born: performance.now() + (pop ? 0 : random(0, 700)),
          life: random(3000, 4200),
        });
      }
      const bursts = burstPoints(s.fireworks?.bursts ?? 4);
      const scale = Math.max(0.7, Math.min(1.15, unit * 1.1));
      bursts.forEach(([bx, by], i) => at(i * (s.fireworks?.spacingMs ?? 450), () => burst(bx, by, scale)));
    }
  });

  /* ---- drawing ---------------------------------------------------------- */

  function drawGlow(glow, now, anchorPoint) {
    const age = now - glow.born;
    if (age < 0) return true;
    const p = age / glow.life;
    if (p >= 1) return false;
    const { x, y, unit } = anchorPoint;
    if (glow.kind === 'glimmer') {
      const size = (s.glimmer?.size ?? 0.17) * 1000 * unit;
      const rise = Math.min(1, age / 220);
      const alpha = rise * (1 - easeOut(Math.max(0, (p - 0.25) / 0.75))) * (s.glimmer?.strength ?? 0.8);
      const radius = size * (reduced ? 1 : 0.7 + 0.45 * easeOut(p));
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, `rgba(255, 246, 214, ${alpha})`);
      g.addColorStop(0.3, `rgba(250, 214, 140, ${alpha * 0.7})`);
      g.addColorStop(1, 'rgba(240, 196, 120, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    } else if (glow.kind === 'star') {
      const size = 46 * unit * Math.sin(Math.PI * Math.min(1, p * 1.1));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p * 0.5);
      ctx.globalAlpha = 0.95 * (1 - p * 0.6);
      ctx.fillStyle = 'rgb(255, 250, 232)';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? size : size * 0.16;
        const a = (i / 8) * TAU - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.shadowColor = 'rgba(230, 180, 90, 0.9)';
      ctx.shadowBlur = 14 * unit;
      ctx.fill();
      ctx.restore();
    } else if (glow.kind === 'ring') {
      const radius = 250 * unit * easeOut(p);
      ctx.save();
      ctx.globalAlpha = 0.65 * (1 - p);
      ctx.strokeStyle = 'rgb(226, 186, 108)';
      ctx.lineWidth = Math.max(1, 3 * unit * (1 - p));
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.stroke();
      ctx.restore();
    } else if (glow.kind === 'flash') {
      const radius = 60 * glow.scale * (0.6 + 0.6 * easeOut(p));
      const alpha = 0.45 * (1 - p);
      const g = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, radius);
      g.addColorStop(0, `rgba(255, 244, 214, ${alpha})`);
      g.addColorStop(1, 'rgba(255, 230, 180, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(glow.x - radius, glow.y - radius, radius * 2, radius * 2);
    }
    return true;
  }

  function drawParticle(q, now, dt, point) {
    const age = now - q.born;
    if (age < 0) return true;
    if (q.x === null) {
      q.x = point.x + random(-6, 6);
      q.y = point.y + random(-6, 6);
    }
    if (age > q.life || q.y > height + 40) return false;
    const t = dt / 1000;
    q.vx -= q.vx * q.drag * t;
    q.vy -= q.vy * q.drag * t;
    q.vy += q.gravity * t;
    q.px = q.x;
    q.py = q.y;
    q.x += q.vx * t;
    q.y += q.vy * t;
    const remaining = 1 - age / q.life;
    const alpha = Math.min(1, remaining * 2.5);

    if (q.kind === 'confetti') {
      q.angle += q.spin * t;
      q.flip += q.flipSpeed * t;
      const sway = Math.sin(age / 1000 * q.swayRate * TAU) * q.sway * t;
      q.x += sway;
      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = q.color;
      ctx.translate(q.x, q.y);
      ctx.rotate(q.angle);
      if (q.shape === 'dot') {
        ctx.beginPath();
        ctx.ellipse(0, 0, q.h * 0.75, q.h * 0.75 * Math.abs(Math.cos(q.flip)) + 0.4, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.scale(1, Math.abs(Math.cos(q.flip)) * 0.9 + 0.1);
        ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
      }
      ctx.restore();
      return true;
    }

    const sprite = glowSprite(q.color);
    if (q.kind === 'spark') {
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = q.color;
      ctx.lineWidth = Math.max(1, q.size * 0.28);
      ctx.beginPath();
      ctx.moveTo(q.px - (q.x - q.px) * 2, q.py - (q.y - q.py) * 2);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    let twinkle = 1;
    if (q.kind === 'spark') twinkle = 0.75 + 0.25 * Math.sin(age / 45);
    if (q.kind === 'mote') twinkle = (0.6 + 0.4 * Math.sin(age * q.twinkle + q.phase)) * Math.min(1, age / 250);
    ctx.globalAlpha = alpha * twinkle;
    const size = q.size * (q.kind === 'mote' ? 1 + (1 - remaining) * 0.35 : 1);
    ctx.drawImage(sprite, q.x - size, q.y - size, size * 2, size * 2);
    ctx.globalAlpha = 1;
    return true;
  }

  let last = start;
  let frame = 0;
  let finished = false;
  let cancelledAt = 0; // when cancel() was called (0: not cancelled)
  let resolveDone;
  const done = new Promise((resolve) => (resolveDone = resolve));

  function loop(now) {
    const dt = Math.min(50, now - last);
    last = now;
    const elapsed = now - start;
    ctx.clearRect(0, 0, width, height);
    if (elapsed > timing.fadeOutAt) {
      fade = Math.max(0, 1 - (elapsed - timing.fadeOutAt) / Math.max(1, timing.endAt - timing.fadeOutAt));
    }
    if (cancelledAt) {
      fade = Math.min(fade, Math.max(0, 1 - (now - cancelledAt) / Math.max(1, interrupted.fadeMs)));
    }
    canvas.style.opacity = String(fade);
    const point = anchor();
    ctx.globalAlpha = 1;
    for (let i = glows.length - 1; i >= 0; i--) {
      if (!drawGlow(glows[i], now, point)) glows.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      if (!drawParticle(particles[i], now, dt, point)) particles.splice(i, 1);
    }
    const copy = showOver();
    if (copy) {
      const c = copy.getContext('2d');
      c.clearRect(0, 0, copy.width, copy.height);
      c.drawImage(canvas, 0, 0);
      copy.style.opacity = String(fade);
    }
    if (elapsed < timing.endAt && fade > 0) {
      frame = requestAnimationFrame(loop);
    } else {
      finish();
    }
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    canvas.remove();
    over?.remove();
    resolveDone();
  }

  /** End early (the letter was closed): quick fade, sounds out, music back. */
  function cancel() {
    if (finished || cancelledAt) return;
    cancelledAt = performance.now();
    timers.forEach((timer) => window.clearTimeout(timer));
    timers.length = 0;
    audio?.stopEffects(interrupted.fadeMs);
    if (!restored) {
      restored = true;
      audio?.unduck(interrupted.musicRestoreMs);
    }
    if (document.hidden) finish(); // no frames will come to fade it
  }

  frame = requestAnimationFrame(loop);
  return { done, cancel };
}
