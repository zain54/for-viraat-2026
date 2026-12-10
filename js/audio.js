/**
 * audio.js
 * ---------------------------------------------------------------------------
 * All sound on the site, in one place: the soundtrack playlist, the
 * visitor's volume / mute / shuffle, short crossfades between tracks, the
 * celebration's sound effects, and "ducking" (lowering the music for a
 * moment). Settings: SOUNDTRACK and SOUND_EFFECTS in js/settings.js.
 *
 *   const audio = createAudio({ soundtrack: SOUNDTRACK, effects: SOUND_EFFECTS });
 *   audio.start();                  // from a click or tap (browsers require it)
 *   audio.togglePlay(); audio.next(); audio.previous(); audio.select(2);
 *   audio.seek(42); audio.setVolume(0.4); audio.setMuted(true); audio.setShuffle(false);
 *   audio.duck(); … audio.unduck(); // lower / restore the music
 *   audio.prepareEffects();         // download + decode the effects early
 *   await audio.playEffect('toast'); // resolves when it has finished
 *   audio.stopEffects(300);          // fade out any that are still playing
 *   audio.subscribe((state) => …);
 *
 * How levels combine. Each track's loudness is
 *     its own fade level × the visitor's volume (0 when muted)
 *       × the duck level × the play/pause fade
 * and each effect's is its configured volume × the visitor's volume
 * relative to EFFECTS_SET_AT, at most 1 (0 when muted). All of these glide
 * smoothly.
 *
 * Where possible the sound runs through the Web Audio API, because that is
 * the only way to set the volume on iPhones and iPads; otherwise the <audio>
 * elements' own volume is used. Missing files and refused playback never
 * break the page: a broken track is skipped, and if nothing can play the
 * player is hidden.
 *
 * Shuffle: the playlist is played in a shuffled order without repeats until
 * every track has played, then reshuffled (avoiding the track that just
 * ended). "Previous" follows what actually played.
 */

import { readStored, writeStored } from './storage.js';

const TICK_MS = 16;
const QUICK_FADE_MS = 500;    // mute / unmute, play / pause
const SKIP_FADE_MS = 450;     // next / previous / choosing a track
const VOLUME_GLIDE_MS = 90;   // dragging the volume slider
// The music volume the effects' levels in SOUND_EFFECTS were set at. At or
// above it they play at those levels; below it they soften in proportion.
// Fixed rather than the default volume, so changing the default never
// changes how loud the effects are.
const EFFECTS_SET_AT = 0.3;
const RESTART_AFTER_S = 3;    // "previous" restarts the track after this

const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));
const smooth = (p) => p * p * (3 - 2 * p);

/** "assets/audio/Growing Up.mp3" → "Growing Up" */
function titleFromPath(src) {
  const file = decodeURIComponent(String(src).split('/').pop() || '');
  return file.replace(/\.[a-z0-9]+$/i, '') || 'Untitled';
}

function shuffled(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** A number that glides towards a target (see tick()). */
function createRamp(value) {
  return { value, from: value, to: value, start: 0, duration: 0, done: null };
}

const isPrefs = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function createAudio({ soundtrack = {}, effects = {} } = {}) {
  const defaultVolume = clamp01(soundtrack.volume ?? 0.3) || 0.3;
  const tracks = (soundtrack.playlist || [])
    .filter((track) => track && track.src)
    .map((track, index) => ({
      index,
      src: track.src,
      title: track.title || titleFromPath(track.src),
      artist: track.artist || '',
      album: track.album || '',
      broken: false,
    }));

  const saved = readStored('sound', {}, isPrefs);
  const prefs = {
    volume: typeof saved.volume === 'number' ? clamp01(saved.volume) : defaultVolume,
    muted: saved.muted === true,
    shuffle: typeof saved.shuffle === 'boolean' ? saved.shuffle : soundtrack.shuffle !== false,
  };

  const state = {
    available: tracks.length ? null : false, // null = not known yet
    started: false,
    userPaused: false,  // the visitor pressed pause
    blocked: false,     // the browser refused to play; play will retry
    index: -1,          // current track
    ducked: false,
  };

  const voices = new Map();   // track index → { audio, level, gain, track }
  const sfx = new Map();      // effect name → { audio, gain, volume, missing }
  const master = createRamp(prefs.muted ? 0 : prefs.volume);
  const effectsLevel = createRamp(prefs.muted ? 0 : effectScale());
  const duckLevel = createRamp(1);
  const transport = createRamp(1);
  const moving = new Set();
  const listeners = new Set();
  let timer = 0;
  let graph = null;     // { ctx } once Web Audio is set up, false if unavailable
  let queue = [];       // this cycle's play order (track indices)
  let pos = -1;         // position of the current track in `queue`
  const history = [];   // what played before the current track
  const forward = [];   // tracks stepped back from with "previous"
  let resumeWhenVisible = false;
  let reported = false;

  function effectScale() {
    return Math.min(1, prefs.volume / EFFECTS_SET_AT);
  }

  /* ---- levels and fades ------------------------------------------------- */

  function apply() {
    const music = master.value * duckLevel.value * transport.value;
    for (const voice of voices.values()) {
      const gain = voice.level.value * music;
      if (voice.gain) voice.gain.gain.value = gain;
      else voice.audio.volume = clamp01(gain);
    }
    for (const effect of sfx.values()) {
      const gain = effect.volume * effectsLevel.value;
      if (effect.gain) effect.gain.gain.value = gain;
      if (effect.audio && !effect.routed) effect.audio.volume = clamp01(gain);
    }
  }

  function tick() {
    timer = 0;
    const now = performance.now();
    for (const ramp of moving) {
      const p = ramp.duration > 0 ? Math.min(1, (now - ramp.start) / ramp.duration) : 1;
      ramp.value = ramp.from + (ramp.to - ramp.from) * smooth(p);
      if (p >= 1) {
        moving.delete(ramp);
        const done = ramp.done;
        ramp.done = null;
        done?.();
      }
    }
    apply();
    if (moving.size) timer = window.setTimeout(tick, TICK_MS);
  }

  function rampTo(ramp, to, ms, done) {
    ramp.from = ramp.value;
    ramp.to = to;
    ramp.start = performance.now();
    ramp.duration = Math.max(0, ms);
    ramp.done = done || null;
    moving.add(ramp);
    if (!timer) tick();
  }

  /* ---- state ------------------------------------------------------------ */

  function currentVoice() {
    return voices.get(state.index) ?? null;
  }

  function snapshot() {
    const voice = currentVoice();
    return {
      ...state,
      playing: Boolean(voice && !voice.audio.paused && !voice.track.broken),
      muted: prefs.muted,
      volume: prefs.volume,
      shuffle: prefs.shuffle,
      track: tracks[state.index] ?? null,
      tracks: tracks.map(({ index, title, artist, album, broken }) => ({ index, title, artist, album, broken })),
    };
  }

  let notifyQueued = false;
  function notify() {
    if (notifyQueued) return;
    notifyQueued = true;
    queueMicrotask(() => {
      notifyQueued = false;
      const view = snapshot();
      listeners.forEach((listener) => listener(view));
      updateMediaSession(view);
    });
  }

  function savePrefs() {
    writeStored('sound', { volume: prefs.volume, muted: prefs.muted, shuffle: prefs.shuffle });
  }

  function report(message) {
    if (reported) return;
    reported = true;
    console.info(`[birthday] ${message}`);
  }

  /* ---- Web Audio -------------------------------------------------------- */

  function route(audio) {
    if (!graph) return null;
    try {
      const gain = graph.ctx.createGain();
      gain.gain.value = 0;
      graph.ctx.createMediaElementSource(audio).connect(gain).connect(graph.ctx.destination);
      audio.volume = 1;
      return gain;
    } catch {
      return null; // keep using the element's own volume
    }
  }

  /** Must run inside a click/tap: browsers only allow sound after one. */
  function unlock() {
    if (graph) {
      if (graph.ctx.state !== 'running') graph.ctx.resume().catch(() => {});
      return;
    }
    if (graph === false) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    graph = false;
    if (!AudioContextClass) return;
    try {
      // iPhone: play like a music app (also with the silent switch on), as a
      // plain <audio> element would.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      graph = { ctx: new AudioContextClass() };
      graph.ctx.resume().catch(() => {});
      for (const voice of voices.values()) voice.gain ??= route(voice.audio);
      for (const effect of sfx.values()) connectEffect(effect);
      apply();
    } catch {
      graph = false;
    }
  }

  /* ---- tracks ----------------------------------------------------------- */

  function voiceFor(index) {
    if (voices.has(index)) return voices.get(index);
    const track = tracks[index];
    if (!track) return null;

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = track.src;
    const voice = { audio, level: createRamp(0), gain: route(audio), track };
    voices.set(index, voice);

    audio.addEventListener('error', () => onTrackError(track));
    audio.addEventListener('canplay', () => {
      if (state.available === null) {
        state.available = true;
        notify();
      }
    });
    audio.addEventListener('timeupdate', () => maybeAdvance(voice));
    audio.addEventListener('ended', () => {
      if (state.index === track.index) next({ fadeMs: 0, auto: true });
    });
    for (const type of ['play', 'pause', 'durationchange']) {
      audio.addEventListener(type, () => {
        if (state.index === track.index) notify();
      });
    }
    apply();
    return voice;
  }

  function onTrackError(track) {
    if (track.broken) return;
    track.broken = true;
    console.info(`[birthday] Music: "${track.src}" could not be loaded; skipping it.`);
    if (tracks.every((t) => t.broken)) {
      state.available = false;
      report('No playable music found. Check the files listed in SOUNDTRACK.playlist (js/settings.js).');
      notify();
      return;
    }
    if (state.index === track.index && state.started) next({ fadeMs: 0, auto: true });
    notify();
  }

  /** Begin the next track a little before this one ends (crossfade). */
  function maybeAdvance(voice) {
    if (voice.track.index !== state.index || voice.advancing) return;
    const { duration, currentTime } = voice.audio;
    const fade = (soundtrack.crossfadeMs ?? 2000) / 1000;
    if (!duration || !Number.isFinite(duration) || playableCount() < 2) return;
    if (duration - currentTime <= fade && duration > fade * 2) {
      voice.advancing = true;
      next({ fadeMs: soundtrack.crossfadeMs ?? 2000, auto: true });
    }
  }

  const playableCount = () => tracks.filter((t) => !t.broken).length;
  const order = () => tracks.filter((t) => !t.broken).map((t) => t.index);

  /** A fresh cycle: shuffled (or in order), not starting with `avoid`. */
  function newCycle(avoid) {
    if (!prefs.shuffle) return order();
    const list = shuffled(order());
    if (list.length > 1 && list[0] === avoid) {
      const swap = 1 + Math.floor(Math.random() * (list.length - 1));
      [list[0], list[swap]] = [list[swap], list[0]];
    }
    return list;
  }

  /** Which track comes next (and move the queue along). */
  function advance() {
    while (forward.length) {
      const index = forward.pop();
      if (!tracks[index]?.broken) return index;
    }
    for (let guard = 0; guard < tracks.length * 2 + 2; guard++) {
      pos += 1;
      if (pos >= queue.length) {
        queue = newCycle(state.index);
        pos = 0;
        if (!queue.length) return -1;
      }
      if (!tracks[queue[pos]]?.broken) return queue[pos];
    }
    return -1;
  }

  /** Load the track expected to play next, so it's ready in time. */
  function preloadUpcoming() {
    const upcoming = forward.length ? forward[forward.length - 1] : queue[pos + 1];
    if (upcoming !== undefined && !tracks[upcoming]?.broken) voiceFor(upcoming);
  }

  function playVoice(voice, fadeMs) {
    state.blocked = false;
    voice.advancing = false;
    if (transport.to < 1) rampTo(transport, 1, QUICK_FADE_MS); // after a pause
    let attempt;
    try {
      attempt = voice.audio.play();
    } catch (error) {
      attempt = Promise.reject(error);
    }
    Promise.resolve(attempt).then(
      () => {
        if (state.available !== true) state.available = true;
        notify();
      },
      (error) => {
        if (error?.name === 'NotAllowedError') {
          state.blocked = true; // pressing play will try again
          notify();
        }
        // Other failures arrive as the element's 'error' event.
      },
    );
    rampTo(voice.level, 1, fadeMs);
  }

  /** Switch to a track: fade the old one out while the new one fades in. */
  function switchTo(index, fadeMs) {
    const previous = currentVoice();
    const voice = voiceFor(index);
    if (!voice) return;
    state.index = index;

    if (previous && previous !== voice) {
      const old = previous;
      rampTo(old.level, 0, fadeMs, () => {
        if (state.index !== old.track.index) old.audio.pause();
      });
    }
    if (previous === voice) voice.level.value = 0;
    try {
      voice.audio.currentTime = 0;
    } catch {
      /* not loaded yet: starts at 0 anyway */
    }
    if (!state.userPaused && !document.hidden) playVoice(voice, fadeMs);
    else voice.level.value = 1; // ready, waiting for play
    preloadUpcoming();
    notify();
  }

  /* ---- public: playback ------------------------------------------------- */

  /** Start the music (fading in from silence). Call from a click or tap. */
  function start() {
    if (state.started || !tracks.length) return;
    state.started = true;
    unlock();
    const first = advance();
    if (first < 0) return;
    switchTo(first, soundtrack.fadeInMs ?? 4000);
  }

  function next({ fadeMs = SKIP_FADE_MS, auto = false } = {}) {
    if (!state.started) return start();
    if (!auto) state.userPaused = false;
    if (state.index >= 0) history.push(state.index);
    const index = advance();
    if (index < 0) return;
    if (index === state.index && auto && playableCount() === 1) {
      // Only one playable track: loop it.
      const voice = currentVoice();
      voice.advancing = false;
      voice.audio.currentTime = 0;
      voice.audio.play().catch(() => {});
      return;
    }
    switchTo(index, fadeMs);
  }

  function previous() {
    if (!state.started) return start();
    state.userPaused = false;
    const voice = currentVoice();
    if (voice && voice.audio.currentTime > RESTART_AFTER_S) return seek(0, true);
    while (history.length) {
      const index = history.pop();
      if (tracks[index]?.broken) continue;
      if (state.index >= 0) forward.push(state.index);
      return switchTo(index, SKIP_FADE_MS);
    }
    seek(0, true);
  }

  /** Play a chosen track now; the playlist carries on from there. */
  function select(index) {
    if (!tracks[index] || tracks[index].broken) return;
    unlock();
    state.started = true;
    state.userPaused = false;
    if (index === state.index) {
      const voice = currentVoice();
      if (voice?.audio.paused) resume();
      return;
    }
    if (state.index >= 0) history.push(state.index);
    forward.length = 0;
    if (prefs.shuffle) {
      const at = queue.indexOf(index, pos + 1);
      if (at !== -1) queue.splice(at, 1);
      queue.splice(pos + 1, 0, index);
      pos += 1;
    } else {
      queue = order();
      pos = queue.indexOf(index);
    }
    switchTo(index, SKIP_FADE_MS);
  }

  function pause() {
    state.userPaused = true;
    rampTo(transport, 0, QUICK_FADE_MS / 2, () => {
      if (state.userPaused) voices.forEach((voice) => voice.audio.pause());
      notify();
    });
    notify();
  }

  function resume() {
    state.userPaused = false;
    if (!state.started) return start();
    unlock();
    const voice = currentVoice();
    if (!voice) return;
    voice.level.value = Math.max(voice.level.value, 1);
    rampTo(transport, 1, QUICK_FADE_MS);
    playVoice(voice, 0);
    notify();
  }

  function togglePlay() {
    const voice = currentVoice();
    if (!state.started || state.userPaused || state.blocked || !voice || voice.audio.paused) resume();
    else pause();
  }

  function seek(seconds, play = false) {
    const voice = currentVoice();
    if (!voice) return;
    const { duration } = voice.audio;
    const target = Math.max(0, Math.min(Number(seconds) || 0, Number.isFinite(duration) ? duration - 0.25 : 0));
    try {
      voice.audio.currentTime = target;
    } catch {
      /* not seekable yet */
    }
    voice.advancing = false;
    if (play && voice.audio.paused) resume();
    notify();
  }

  /* ---- public: volume, mute, shuffle ------------------------------------ */

  function setMuted(muted) {
    prefs.muted = Boolean(muted);
    savePrefs();
    rampTo(master, prefs.muted ? 0 : prefs.volume, QUICK_FADE_MS);
    rampTo(effectsLevel, prefs.muted ? 0 : effectScale(), QUICK_FADE_MS);
    // Unmuting is a click: it may also start the music (never the reverse).
    if (!prefs.muted) {
      unlock();
      if (!state.started) start();
      else if (state.blocked) resume();
    }
    notify();
  }

  function setVolume(volume) {
    prefs.volume = clamp01(volume);
    savePrefs();
    if (!prefs.muted) {
      rampTo(master, prefs.volume, VOLUME_GLIDE_MS);
      rampTo(effectsLevel, effectScale(), VOLUME_GLIDE_MS);
    }
    notify();
  }

  function setShuffle(on) {
    prefs.shuffle = Boolean(on);
    savePrefs();
    forward.length = 0;
    if (state.index < 0) {
      queue = newCycle(-1);
      pos = -1;
    } else if (prefs.shuffle) {
      queue = [state.index, ...shuffled(order().filter((i) => i !== state.index))];
      pos = 0;
    } else {
      queue = order();
      pos = queue.indexOf(state.index);
    }
    preloadUpcoming();
    notify();
  }

  /* ---- public: ducking and effects -------------------------------------- */

  /** Lower the music to `level` (0–1 of its current loudness). */
  function duck(level = 0.35, ms = 700) {
    state.ducked = true;
    rampTo(duckLevel, clamp01(level), ms);
  }

  /** Bring the music back to the visitor's own level. */
  function unduck(ms = 1500) {
    state.ducked = false;
    rampTo(duckLevel, 1, ms);
  }

  /*
   * Sound effects. Each one is downloaded and decoded ahead of time (see
   * prepareEffects), then played from memory, so it starts the instant it
   * is asked for and lines up with the picture. Every play is a separate
   * sound, so effects overlap naturally instead of cutting each other off.
   * Without Web Audio, a plain <audio> element per effect is used instead.
   */

  function effectMissing(effect, why = 'could not be loaded') {
    if (!effect.missing) console.info(`[birthday] Sound effect "${effect.src}" ${why}; continuing silently.`);
    effect.missing = true;
  }

  /** Connect an effect to Web Audio (once that exists) and decode it. */
  function connectEffect(effect) {
    if (!graph || effect.missing) return;
    if (!effect.gain) {
      effect.gain = graph.ctx.createGain();
      effect.gain.connect(graph.ctx.destination);
      apply();
    }
    if (effect.buffer || effect.decoding || !effect.bytes) return;
    const bytes = effect.bytes;
    effect.decoding = effect.bytes.then((data) => {
      if (!data) return null;
      // The callback form also works in older Safari.
      return new Promise((resolve, reject) => graph.ctx.decodeAudioData(data, resolve, reject));
    }).then(
      (buffer) => {
        if (buffer) effect.buffer = buffer;
        return buffer;
      },
      () => {
        // Not a format this browser can decode: try a plain <audio> element.
        if (bytes === effect.bytes) useElement(effect);
        return null;
      },
    );
  }

  function useElement(effect) {
    if (effect.audio) return;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = effect.src;
    audio.addEventListener('error', () => effectMissing(effect));
    effect.audio = audio;
    if (graph) {
      try {
        graph.ctx.createMediaElementSource(audio).connect(effect.gain);
        audio.volume = 1;
        effect.routed = true;
      } catch {
        /* its own volume is used */
      }
    }
    apply();
  }

  function effectFor(name) {
    if (sfx.has(name)) return sfx.get(name);
    const config = effects[name];
    if (!config?.src) return null;
    const effect = {
      name,
      src: config.src,
      volume: clamp01(config.volume ?? 0.6),
      gain: null,      // Web Audio gain node
      bytes: null,     // Promise<ArrayBuffer|null>: the downloaded file
      decoding: null,
      buffer: null,    // decoded sound, ready to play
      audio: null,     // fallback <audio> element
      routed: false,   // …played through `gain`
      missing: false,
    };
    sfx.set(name, effect);
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass && typeof fetch === 'function' && graph !== false) {
      effect.bytes = fetch(config.src)
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.arrayBuffer();
        })
        .catch(() => {
          effectMissing(effect);
          return null;
        });
      connectEffect(effect);
    } else {
      useElement(effect);
    }
    return effect;
  }

  /**
   * Start downloading and decoding every effect, so they're ready to play
   * on time. Safe to call more than once; it's done when the main page
   * shows (if the celebration may still come).
   */
  function prepareEffects() {
    Object.keys(effects).forEach(effectFor);
  }

  /** Decoded effects won't wait longer than this; a late sound is skipped. */
  const EFFECT_LATE_MS = 300;

  /**
   * Play a sound effect. Silent (resolves at once) when muted, when the
   * file is missing, or when the browser refuses. Resolves when it ends,
   * with true if it was heard.
   */
  function playEffect(name) {
    const effect = effectFor(name);
    if (!effect || effect.missing || prefs.muted) return Promise.resolve(false);
    unlock();
    connectEffect(effect);
    if (effect.buffer) return playBuffer(effect);
    if (effect.audio) return playElement(effect);
    if (effect.decoding) {
      // Still loading: play only if it's ready almost at once.
      const asked = performance.now();
      return effect.decoding.then(() => {
        if (effect.buffer && performance.now() - asked < EFFECT_LATE_MS) return playBuffer(effect);
        if (effect.audio) return playElement(effect);
        return false;
      });
    }
    return Promise.resolve(false);
  }

  // Effects that are sounding right now, so they can be faded out early.
  const sounding = new Set();

  function playBuffer(effect) {
    return new Promise((resolve) => {
      try {
        const source = graph.ctx.createBufferSource();
        const fader = graph.ctx.createGain(); // this one play's own level
        source.buffer = effect.buffer;
        source.connect(fader).connect(effect.gain);
        const entry = {
          stop(ms) {
            const now = graph.ctx.currentTime;
            fader.gain.setValueAtTime(fader.gain.value, now);
            fader.gain.linearRampToValueAtTime(0, now + ms / 1000);
            try { source.stop(now + ms / 1000 + 0.02); } catch { /* already stopped */ }
          },
        };
        sounding.add(entry);
        const done = () => {
          window.clearTimeout(limit);
          sounding.delete(entry);
          source.disconnect();
          fader.disconnect();
          resolve(true);
        };
        const limit = window.setTimeout(done, effect.buffer.duration * 1000 + 800);
        source.onended = done;
        source.start();
      } catch {
        resolve(false);
      }
    });
  }

  function playElement(effect) {
    const { audio } = effect;
    return new Promise((resolve) => {
      let finished = false;
      const entry = {
        stop() {
          audio.pause();
          finish(true);
        },
      };
      const finish = (played) => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        audio.removeEventListener('ended', onEnd);
        audio.removeEventListener('error', onFail);
        sounding.delete(entry);
        resolve(played);
      };
      const onEnd = () => finish(true);
      const onFail = () => finish(false);
      const limit = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 + 800 : 9000;
      const timeout = window.setTimeout(() => finish(true), limit);
      sounding.add(entry);
      audio.addEventListener('ended', onEnd);
      audio.addEventListener('error', onFail);
      try {
        audio.currentTime = 0;
      } catch {
        /* not loaded yet */
      }
      Promise.resolve(audio.play()).catch(onFail);
    });
  }

  /** Fade out every sound effect that is still playing (e.g. the letter was closed early). */
  function stopEffects(ms = 300) {
    for (const entry of [...sounding]) entry.stop(Math.max(0, ms));
  }

  /* ---- background tab, lock screen -------------------------------------- */

  // Pause while the tab is hidden; carry on when it's back, unless the
  // visitor had paused the music themselves.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const voice = currentVoice();
      resumeWhenVisible = Boolean(voice && !voice.audio.paused);
      voices.forEach((v) => v.audio.pause());
    } else if (resumeWhenVisible && !state.userPaused) {
      resumeWhenVisible = false;
      unlock();
      const voice = currentVoice();
      if (voice) {
        voice.level.value = 0;
        playVoice(voice, 1200);
      }
    }
  });

  function updateMediaSession(view) {
    const session = navigator.mediaSession;
    if (!session || !view.track || typeof window.MediaMetadata !== 'function') return;
    try {
      if (session.metadata?.title !== view.track.title) {
        session.metadata = new window.MediaMetadata({
          title: view.track.title,
          artist: view.track.artist,
          album: view.track.album,
        });
      }
      session.playbackState = view.playing ? 'playing' : 'paused';
    } catch {
      /* not supported here */
    }
  }

  if (navigator.mediaSession) {
    const handlers = { play: resume, pause, nexttrack: () => next(), previoustrack: previous };
    for (const [action, handler] of Object.entries(handlers)) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* action not supported */
      }
    }
  }

  // Plan the first cycle and start loading its first track straight away,
  // so the music is ready the moment the visitor clicks.
  if (tracks.length) {
    queue = newCycle(-1);
    pos = -1;
    voiceFor(queue[0]);
  } else {
    report('No soundtrack configured (SOUNDTRACK.playlist in js/settings.js).');
  }

  return {
    start,
    togglePlay,
    play: resume,
    pause,
    next: () => next(),
    previous,
    select,
    seek,
    setVolume,
    setMuted,
    toggleMuted: () => setMuted(!prefs.muted),
    setShuffle,
    duck,
    unduck,
    playEffect,
    stopEffects,
    prepareEffects,
    /** Current position and length of the playing track, in seconds. */
    time() {
      const voice = currentVoice();
      if (!voice) return { current: 0, duration: 0 };
      const { currentTime, duration } = voice.audio;
      return { current: currentTime || 0, duration: Number.isFinite(duration) ? duration : 0 };
    },
    get state() {
      return snapshot();
    },
    /** Be told whenever anything changes. Returns an unsubscribe function. */
    subscribe(listener) {
      listeners.add(listener);
      listener(snapshot());
      return () => listeners.delete(listener);
    },
  };
}
