/**
 * music-player.js
 * ---------------------------------------------------------------------------
 * The small music player in the bottom-right corner. Collapsed, it is a
 * little pill: a music note (three moving bars while music plays), the
 * track title on wider screens, and a small chevron. Clicking it opens a
 * compact panel: what's playing (with composer and album, when set in
 * js/settings.js), a seekable progress bar, previous / play-pause / next,
 * shuffle, mute and volume, and the list of tracks, where the current one
 * carries a small equalizer. Escape, a click elsewhere, or opening a letter
 * closes it.
 *
 * It only shows itself once the main page is visible and some music can
 * actually play, and it always reflects the real playback state from
 * js/audio.js. Styles: css/styles.css, "Music player".
 */

const ICONS = {
  note: '<path d="M9 17.4V6.3l9.4-2v11.2"/><circle cx="6.8" cy="17.5" r="2.3"/><circle cx="16.2" cy="15.5" r="2.3"/>',
  play: '<path class="fill" d="M8.5 5.8v12.4l10-6.2z"/>',
  pause: '<path class="fill" d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/>',
  previous: '<path d="M6.5 6v12"/><path class="fill" d="M18 6.4 9 12l9 5.6z"/>',
  next: '<path d="M17.5 6v12"/><path class="fill" d="M6 6.4 15 12l-9 5.6z"/>',
  shuffle:
    '<path d="M3.5 7.2h3.2c2.1 0 3.3 1 4.4 2.8l1.8 3c1.1 1.9 2.3 2.9 4.5 2.9h3"/>' +
    '<path d="M3.5 16.8h3.2c1.5 0 2.5-.5 3.3-1.4M14 8.6c.8-.9 1.8-1.4 3.4-1.4h3"/>' +
    '<path d="M18 4.8l2.4 2.4L18 9.6M18 13.6l2.4 2.4-2.4 2.4"/>',
  soundOn:
    '<path class="soft" d="M4.5 9.6h3l4.2-3.4v11.6l-4.2-3.4h-3z"/><path d="M14.8 9.4a3.7 3.7 0 0 1 0 5.2M17.2 7a7.1 7.1 0 0 1 0 10"/>',
  soundOff:
    '<path class="soft" d="M4.5 9.6h3l4.2-3.4v11.6l-4.2-3.4h-3z"/><path d="M15.3 9.8l4.4 4.4M19.7 9.8l-4.4 4.4"/>',
  chevron: '<path d="M7 14.2l5-5 5 5"/>',
};

const bars = (className) => `<span class="${className}" aria-hidden="true"><i></i><i></i><i></i></span>`;

const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function el(tag, className, attributes = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function iconButton(className, label, iconName) {
  const button = el('button', `player__button ${className}`, { type: 'button', 'aria-label': label });
  button.innerHTML = icon(iconName);
  return button;
}

/**
 * @param {ReturnType<import('../audio.js').createAudio>} audio
 * @returns {{ reveal(delayMs?: number): void, collapse(): void }}
 */
export function createMusicPlayer(audio) {
  const root = el('div', 'player', { role: 'region', 'aria-label': 'Music player' });

  /* Collapsed pill */
  const toggle = el('button', 'player__toggle', {
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': 'player-panel',
  });
  const toggleIcon = el('span', 'player__toggle-icon');
  toggleIcon.innerHTML = icon('note') + bars('player__bars');
  const toggleText = el('span', 'player__toggle-text');
  const chevron = el('span', 'player__chevron', { 'aria-hidden': 'true' });
  chevron.innerHTML = icon('chevron');
  toggle.append(toggleIcon, toggleText, chevron);

  /* Panel */
  const panel = el('div', 'player__panel', { id: 'player-panel' });
  const now = el('div', 'player__now');
  const eyebrow = el('p', 'player__eyebrow');
  eyebrow.textContent = 'Now playing';
  const title = el('p', 'player__title');
  const meta = el('p', 'player__meta');
  now.append(eyebrow, title, meta);

  const progress = el('div', 'player__progress');
  const seek = el('input', 'player__range player__seek', {
    type: 'range', min: '0', max: '1000', step: '1', value: '0', 'aria-label': 'Position in track',
  });
  const times = el('div', 'player__times', { 'aria-hidden': 'true' });
  const elapsedEl = el('span');
  const durationEl = el('span');
  times.append(elapsedEl, durationEl);
  progress.append(seek, times);

  const controls = el('div', 'player__controls');
  const shuffleButton = iconButton('player__shuffle', 'Shuffle', 'shuffle');
  const prevButton = iconButton('player__prev', 'Previous track', 'previous');
  const playButton = iconButton('player__play', 'Play', 'play');
  const nextButton = iconButton('player__next', 'Next track', 'next');
  const muteButton = iconButton('player__mute', 'Mute', 'soundOn');
  controls.append(shuffleButton, prevButton, playButton, nextButton, muteButton);

  const volumeRow = el('div', 'player__volume');
  const volumeLabel = el('span', 'player__volume-label', { 'aria-hidden': 'true' });
  volumeLabel.textContent = 'Volume';
  const volume = el('input', 'player__range player__volume-range', {
    type: 'range', min: '0', max: '100', step: '1', 'aria-label': 'Music volume',
  });
  const volumeValue = el('span', 'player__volume-value', { 'aria-hidden': 'true' });
  volumeRow.append(volumeLabel, volume, volumeValue);

  const list = el('ol', 'player__list', { 'aria-label': 'Tracks' });

  panel.append(now, progress, controls, volumeRow, list);
  // The toggle comes first, so Tab moves from it into the open panel; CSS
  // shows the panel above it.
  root.append(toggle, panel);
  document.body.append(root);

  let revealed = false;
  let open = false;
  let seeking = false;
  let clock = 0;
  let renderedTracks = '';
  let lastState = audio.state;
  const trackButtons = [];

  /* ---- rendering -------------------------------------------------------- */

  function renderTracks(state) {
    const key = state.tracks.map((t) => `${t.title}|${t.artist}|${t.broken}`).join('/');
    if (key === renderedTracks) return;
    renderedTracks = key;
    list.replaceChildren();
    trackButtons.length = 0;
    for (const track of state.tracks) {
      const item = el('li');
      const button = el('button', 'player__track', { type: 'button' });
      // The number, or (for the current track) a small equalizer.
      const marker = el('span', 'player__track-marker', { 'aria-hidden': 'true' });
      const number = el('span', 'player__track-number');
      number.textContent = String(track.index + 1);
      marker.append(number);
      marker.insertAdjacentHTML('beforeend', bars('player__track-eq'));
      const name = el('span', 'player__track-title');
      name.textContent = track.title;
      button.append(marker, name);
      if (track.broken) {
        button.disabled = true;
        button.title = 'This file could not be loaded';
        const note = el('span', 'player__track-artist');
        note.textContent = 'unavailable';
        button.append(note);
      }
      button.addEventListener('click', () => audio.select(track.index));
      item.append(button);
      list.append(item);
      trackButtons[track.index] = button;
    }
  }

  function render(state) {
    lastState = state;
    renderTracks(state);
    const track = state.track;
    const playing = state.playing && !state.userPaused;

    title.textContent = track ? track.title : 'Music';
    meta.textContent = track ? [track.artist, track.album].filter(Boolean).join(' · ') : '';
    meta.hidden = !meta.textContent;
    toggleText.textContent = track ? track.title : 'Music';
    toggle.setAttribute(
      'aria-label',
      `Music player${track ? `: ${track.title}` : ''}${playing ? ', playing' : ', paused'}`,
    );
    root.classList.toggle('is-playing', playing && !state.muted);

    playButton.innerHTML = icon(playing ? 'pause' : 'play');
    playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    shuffleButton.setAttribute('aria-pressed', String(state.shuffle));
    muteButton.innerHTML = icon(state.muted || state.volume === 0 ? 'soundOff' : 'soundOn');
    muteButton.setAttribute('aria-label', state.muted ? 'Unmute' : 'Mute');
    muteButton.setAttribute('aria-pressed', String(state.muted));

    const percent = Math.round(state.volume * 100);
    volumeValue.textContent = state.muted ? 'muted' : `${percent}%`;
    if (document.activeElement !== volume) volume.value = String(percent);
    volume.setAttribute('aria-valuetext', state.muted ? `${percent}%, muted` : `${percent}%`);
    volume.style.setProperty('--fill', `${percent}%`);

    trackButtons.forEach((button, index) => {
      if (!button) return;
      if (index === state.index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });

    const usable = state.available === true || (state.started && state.available !== false);
    root.classList.toggle('is-shown', revealed && usable);
    if (!usable && open) setOpen(false);
    renderTime();
  }

  function renderTime() {
    const { current, duration } = audio.time();
    if (!seeking) {
      const value = duration ? Math.round((current / duration) * 1000) : 0;
      seek.value = String(value);
      seek.style.setProperty('--fill', `${value / 10}%`);
      elapsedEl.textContent = formatTime(current);
    }
    durationEl.textContent = formatTime(duration);
    seek.setAttribute('aria-valuetext', `${formatTime(seeking ? (seek.value / 1000) * duration : current)} of ${formatTime(duration)}`);
    seek.disabled = !duration;
  }

  /* ---- open / close ----------------------------------------------------- */

  function setOpen(value, { focusToggle = false } = {}) {
    open = value;
    root.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    window.clearInterval(clock);
    if (open) {
      renderTime();
      clock = window.setInterval(renderTime, 250);
    }
    if (!open && focusToggle) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => setOpen(!open));

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false, { focusToggle: true });
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (open && !root.contains(event.target)) setOpen(false);
  }, true);

  /* ---- controls --------------------------------------------------------- */

  playButton.addEventListener('click', () => audio.togglePlay());
  prevButton.addEventListener('click', () => audio.previous());
  nextButton.addEventListener('click', () => audio.next());
  shuffleButton.addEventListener('click', () => audio.setShuffle(!lastState.shuffle));
  muteButton.addEventListener('click', () => audio.toggleMuted());

  volume.addEventListener('input', () => {
    const value = Number(volume.value) / 100;
    audio.setVolume(value);
    volume.style.setProperty('--fill', `${volume.value}%`);
    volumeValue.textContent = `${volume.value}%`;
    if (value > 0 && lastState.muted) audio.setMuted(false);
  });

  seek.addEventListener('input', () => {
    seeking = true;
    const { duration } = audio.time();
    elapsedEl.textContent = formatTime((Number(seek.value) / 1000) * duration);
    seek.style.setProperty('--fill', `${Number(seek.value) / 10}%`);
  });
  seek.addEventListener('change', () => {
    const { duration } = audio.time();
    audio.seek((Number(seek.value) / 1000) * duration);
    seeking = false;
    renderTime();
  });

  audio.subscribe(render);

  return {
    /** Fade the player in (after the introduction). */
    reveal(delayMs = 0) {
      window.setTimeout(() => {
        revealed = true;
        render(audio.state);
      }, delayMs);
    },
    collapse() {
      if (open) setOpen(false);
    },
  };
}
