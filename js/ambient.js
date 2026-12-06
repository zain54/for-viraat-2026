/**
 * ambient.js
 * ---------------------------------------------------------------------------
 * The everyday atmosphere: softly glowing motes (warm white, muted gold and
 * pale cream) drifting slowly across the whole screen, some of them gently
 * twinkling. One canvas per screen (main page, introduction), drawn above
 * the picture so its opaque background can't hide them, and never in the
 * way of the mouse, taps or the keyboard.
 *
 * Kept light for older phones: the number of motes scales with the screen
 * size, about 30 frames a second, and nothing at all while the tab is
 * hidden, while a letter is open, or when the visitor's system asks for
 * reduced motion. (The one-time birthday celebration is separate:
 * js/celebration.js.)
 *
 * Settings: AMBIENT in js/settings.js. The paper texture and warm light are
 * CSS (css/styles.css, "Atmosphere"); applyAtmosphere() passes their
 * strengths from the settings to CSS.
 */

const FRAME_MS = 1000 / 30;
const REFERENCE_AREA = 1440 * 900; // `count` is for a screen this size

/** Colour sets. Each mote picks one by weight: glow colour and bright core. */
const PALETTES = {
  // On the light page: muted gold motes show the most; cream and warm white
  // add soft light.
  day: [
    { rgb: '190, 150, 78', core: '236, 210, 156', weight: 0.5 },   // muted gold
    { rgb: '214, 190, 146', core: '252, 244, 226', weight: 0.3 },  // pale cream
    { rgb: '236, 222, 196', core: '255, 255, 252', weight: 0.2 },  // warm white
  ],
  // On the dark introduction: embers and candle-light.
  night: [
    { rgb: '232, 186, 112', core: '255, 228, 178', weight: 0.5 },
    { rgb: '246, 222, 180', core: '255, 244, 222', weight: 0.35 },
    { rgb: '255, 240, 214', core: '255, 252, 244', weight: 0.15 },
  ],
};

function makeSprite({ rgb, core }, size = 48) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext('2d');
  const r = size / 2;
  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  gradient.addColorStop(0, `rgba(${core}, 1)`);
  gradient.addColorStop(0.2, `rgba(${core}, 0.95)`);
  gradient.addColorStop(0.36, `rgba(${rgb}, 0.6)`);
  gradient.addColorStop(0.65, `rgba(${rgb}, 0.18)`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

const random = (min, max) => min + Math.random() * (max - min);

function pickWeighted(list) {
  let roll = Math.random();
  for (const item of list) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}

/** Pass the CSS-side strengths (grain, light, vignette, ornaments) to CSS. */
export function applyAtmosphere(settings = {}) {
  const root = document.documentElement.style;
  const num = (value, fallback) => (Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : fallback);
  root.setProperty('--grain-strength', String(num(settings.grain, 1)));
  root.setProperty('--light-strength', String(num(settings.lighting, 1)));
  root.setProperty('--vignette-strength', String(num(settings.vignette, 1)));
  document.documentElement.classList.toggle('no-ornaments', settings.ornaments === false);
}

/**
 * @param {object} settings  AMBIENT.particles or AMBIENT.introParticles
 * @param {object} [options]
 * @param {Element} [options.container]  where the canvas goes (default: body)
 * @param {'day'|'night'} [options.palette]
 * @param {string} [options.className]
 * @returns {{ start(delayMs?: number): void, stop(): void, hold(reason): void, release(reason): void }}
 */
export function createDust(settings = {}, { container = document.body, palette = 'day', className = 'dust' } = {}) {
  const enabled = settings.enabled !== false;
  const count = Math.max(0, Number(settings.count ?? 40));
  const speed = Math.max(0, Number(settings.speed ?? 1));
  const opacity = Math.max(0, Number(settings.opacity ?? 1));
  const sizeScale = Math.max(0.2, Number(settings.size ?? 1));
  const colours = PALETTES[palette] || PALETTES.day;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let canvas = null;
  let ctx = null;
  let sprites = null;
  let motes = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let wanted = false;
  let stopped = false;
  const holds = new Set();

  function makeMote(anywhere) {
    const colour = pickWeighted(colours);
    const soft = Math.random() < 0.22; // a few larger, out-of-focus ones
    const twinkles = Math.random() < 0.35;
    return {
      sprite: sprites.get(colour),
      x: random(0, width),
      y: anywhere ? random(0, height) : height + random(10, 60),
      size: (soft ? random(18, 34) : random(7, 14)) * sizeScale, // CSS px
      alpha: (soft ? random(0.2, 0.34) : random(0.6, 1)) * opacity,
      rise: random(4, 12) * speed,
      drift: random(-2, 3) * speed,
      sway: random(6, 20),
      swayRate: random(0.03, 0.09) * Math.max(0.3, speed),
      twinkleRate: twinkles ? random(0.15, 0.4) : random(0.03, 0.07),
      twinkleDepth: twinkles ? 0.65 : 0.3,
      phase: random(0, Math.PI * 2),
    };
  }

  function targetCount() {
    if (count === 0) return 0;
    const scaled = Math.round(count * ((width * height) / REFERENCE_AREA) ** 0.75);
    return Math.max(Math.min(count, 10), Math.min(Math.round(count * 1.6), scaled));
  }

  function resize() {
    const rect = container === document.body ? null : container.getBoundingClientRect();
    width = rect ? rect.width : window.innerWidth;
    height = rect ? rect.height : window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const target = targetCount();
    while (motes.length < target) motes.push(makeMote(true));
    motes.length = target;
  }

  function draw(dt) {
    ctx.clearRect(0, 0, width, height);
    elapsed += dt;
    const turn = Math.PI * 2;
    for (const mote of motes) {
      mote.y -= mote.rise * dt;
      mote.x += mote.drift * dt;
      if (mote.y < -40 || mote.x > width + 40 || mote.x < -40) Object.assign(mote, makeMote(false));
      const sway = Math.sin(elapsed * mote.swayRate * turn + mote.phase) * mote.sway;
      const twinkle =
        1 - mote.twinkleDepth * (0.5 + 0.5 * Math.sin(elapsed * mote.twinkleRate * turn + mote.phase * 1.7));
      ctx.globalAlpha = Math.min(1, mote.alpha * twinkle);
      const s = mote.size;
      ctx.drawImage(mote.sprite, mote.x + sway - s / 2, mote.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - last < FRAME_MS - 2) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    draw(dt);
  }

  const shouldRun = () =>
    enabled && count > 0 && wanted && !stopped && !holds.size && !reducedMotion.matches && !document.hidden;

  function update() {
    if (shouldRun()) {
      if (!canvas) create();
      canvas.classList.add('is-shown');
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (canvas && (reducedMotion.matches || stopped)) canvas.classList.remove('is-shown');
    }
  }

  function create() {
    canvas = document.createElement('canvas');
    canvas.className = className;
    canvas.setAttribute('aria-hidden', 'true');
    container.append(canvas);
    ctx = canvas.getContext('2d');
    sprites = new Map(colours.map((colour) => [colour, makeSprite(colour)]));
    resize();
    draw(0); // begin with the motes already in place
    let pending = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(resize);
    });
  }

  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener?.('change', update);

  return {
    /** Begin (after an optional delay). Safe to call more than once. */
    start(delayMs = 0) {
      if (!enabled) return;
      window.setTimeout(() => {
        wanted = true;
        update();
      }, delayMs);
    },
    /** Stop for good (e.g. the introduction has been left). */
    stop() {
      stopped = true;
      update();
    },
    /** Pause for a reason (e.g. 'letter'); resumes once every hold is released. */
    hold(reason) {
      holds.add(reason);
      update();
    },
    release(reason) {
      holds.delete(reason);
      update();
    },
  };
}
