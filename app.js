/**
 * HueTunes — Color-psychology music discovery
 * Maps hues and color names to songs via the iTunes Search API.
 */

const ITUNES_API = 'https://itunes.apple.com/search';
const RESULT_LIMIT = 12;
const DEFAULT_HUE = 240;
const DEFAULT_BG = '#1a1a2e';

/** Maps standard color keywords to optimized search terms. */
const COLOR_MAP = {
  red:    { search: 'Red',         hue: 0,   mood: 'Passionate & intense' },
  crimson:{ search: 'Crimson',     hue: 350, mood: 'Bold & dramatic' },
  blue:   { search: 'Blue',        hue: 220, mood: 'Calm & reflective' },
  indigo: { search: 'Indigo',      hue: 245, mood: 'Deep & contemplative' },
  green:  { search: 'Green',       hue: 140, mood: 'Natural & grounded' },
  sage:   { search: 'Sage',        hue: 150, mood: 'Serene & earthy' },
  gold:   { search: 'Gold',        hue: 45,  mood: 'Warm & radiant' },
  purple: { search: 'Purple Rain', hue: 280, mood: 'Mystical & creative' },
  violet: { search: 'Violet',      hue: 270, mood: 'Dreamy & ethereal' },
  orange: { search: 'Orange',      hue: 30,  mood: 'Energetic & vibrant' },
  yellow: { search: 'Yellow',      hue: 55,  mood: 'Joyful & bright' },
  pink:   { search: 'Pink',        hue: 330, mood: 'Playful & tender' },
  teal:   { search: 'Teal',        hue: 175, mood: 'Balanced & soothing' },
  cyan:   { search: 'Cyan',        hue: 190, mood: 'Fresh & airy' },
  black:  { search: 'Black',       hue: 0,   mood: 'Powerful & sleek' },
  white:  { search: 'White',       hue: 0,   mood: 'Pure & minimal' },
};

/** Hue ranges mapped to color psychology search terms. */
const HUE_PROFILES = [
  { max: 15,  name: 'Crimson',  mood: 'Passionate & intense',   search: 'Red' },
  { max: 35,  name: 'Tangerine', mood: 'Energetic & warm',      search: 'Orange' },
  { max: 55,  name: 'Amber',    mood: 'Radiant & optimistic',   search: 'Gold' },
  { max: 75,  name: 'Sunshine', mood: 'Joyful & bright',         search: 'Yellow' },
  { max: 150, name: 'Emerald',  mood: 'Natural & grounded',     search: 'Green' },
  { max: 190, name: 'Teal',     mood: 'Balanced & soothing',    search: 'Teal' },
  { max: 220, name: 'Azure',    mood: 'Calm & reflective',      search: 'Blue' },
  { max: 260, name: 'Indigo',   mood: 'Deep & contemplative',   search: 'Indigo' },
  { max: 290, name: 'Violet',   mood: 'Mystical & creative',    search: 'Purple Rain' },
  { max: 320, name: 'Rose',     mood: 'Romantic & tender',      search: 'Pink' },
  { max: 360, name: 'Crimson',  mood: 'Passionate & intense',   search: 'Red' },
];

// DOM references
const searchForm = document.getElementById('search-form');
const colorInput = document.getElementById('color-input');
const searchBtn = document.getElementById('search-btn');
const wheelSearchBtn = document.getElementById('wheel-search-btn');
const statusEl = document.getElementById('status');
const resultsGrid = document.getElementById('results-grid');
const colorWheelCanvas = document.getElementById('color-wheel');
const colorSwatch = document.getElementById('color-swatch');
const colorNameEl = document.getElementById('color-name');
const colorMoodEl = document.getElementById('color-mood');
const wheelPulse = document.getElementById('wheel-pulse');
const featuredCard = document.getElementById('featured-card');
const featuredArtwork = document.getElementById('featured-artwork');
const featuredTitle = document.getElementById('featured-title');
const featuredArtist = document.getElementById('featured-artist');
const featuredLink = document.getElementById('featured-link');

// Color wheel state
let selectedHue = DEFAULT_HUE;
let wheelCtx = null;
let wheelSize = 0;
let wheelCenter = 0;
let wheelInnerRadius = 0;
let wheelOuterRadius = 0;
let isDragging = false;
let currentSongs = [];

// ---------------------------------------------------------------------------
// Color utilities
// ---------------------------------------------------------------------------

function hslToHex(h, s, l) {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60)       { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else              { r = c; b = x; }

  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function hueToProfile(hue) {
  const normalized = ((hue % 360) + 360) % 360;
  return HUE_PROFILES.find((p) => normalized <= p.max) || HUE_PROFILES[HUE_PROFILES.length - 1];
}

function hashToMutedColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return { hue, bgColor: hslToHex(hue, 28, 16) };
}

/**
 * Resolves user input into an iTunes search term and theme hue.
 * @param {string} input
 * @returns {{ searchTerm: string, hue: number, colorName: string, mood: string }}
 */
function resolveColorQuery(input) {
  const trimmed = input.trim();
  const key = trimmed.toLowerCase();

  if (COLOR_MAP[key]) {
    const entry = COLOR_MAP[key];
    return {
      searchTerm: entry.search,
      hue: entry.hue,
      colorName: trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase(),
      mood: entry.mood,
    };
  }

  const { hue } = hashToMutedColor(trimmed);
  const profile = hueToProfile(hue);
  return {
    searchTerm: trimmed,
    hue,
    colorName: trimmed,
    mood: profile.mood,
  };
}

/**
 * Applies a full adaptive theme derived from the selected hue.
 * @param {number} hue - Hue value 0–360
 */
function applyAdaptiveTheme(hue) {
  const h = ((hue % 360) + 360) % 360;
  const bgColor = hslToHex(h, 35, 14);
  const accentColor = hslToHex(h, 72, 58);
  const accentHover = hslToHex(h, 68, 68);
  const luminance = getLuminance(bgColor);
  const isLight = luminance > 0.35;

  const { r, g, b } = hexToRgb(bgColor);
  const accentRgb = hexToRgb(accentColor);

  const root = document.documentElement;
  root.style.setProperty('--hue', String(Math.round(h)));
  root.style.setProperty('--page-tint', bgColor);
  root.style.setProperty('--page-tint-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--accent', accentColor);
  root.style.setProperty('--accent-hover', accentHover);
  root.style.setProperty('--accent-rgb', `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`);
  root.style.setProperty('--text-primary', isLight ? '#1a1a1f' : '#f5f5f7');
  root.style.setProperty('--text-secondary', isLight ? 'rgba(26, 26, 31, 0.6)' : 'rgba(245, 245, 247, 0.65)');
  root.style.setProperty('--text-on-accent', isLight ? '#1a1a1f' : '#ffffff');
  root.style.setProperty('--glass-bg', isLight ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.08)');
  root.style.setProperty('--glass-border', isLight ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.14)');
  root.style.setProperty('--surface', isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)');
  root.style.setProperty('--surface-hover', isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.11)');
  root.style.setProperty('--border', isLight ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.12)');
  root.style.setProperty('--focus-ring', `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.4)`);
  root.style.setProperty('--orb-1', `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.35)`);
  root.style.setProperty('--orb-2', `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.2)`);
  root.style.setProperty('--orb-3', `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.15)`);

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bgColor);

  if (colorSwatch) {
    colorSwatch.style.background = `hsl(${h}, 70%, 50%)`;
  }
}

function updateColorLabels(hue) {
  const profile = hueToProfile(hue);
  if (colorNameEl) colorNameEl.textContent = profile.name;
  if (colorMoodEl) colorMoodEl.textContent = profile.mood;
  if (colorWheelCanvas) {
    colorWheelCanvas.setAttribute('aria-valuenow', String(Math.round(hue)));
  }
}

function triggerWheelPulse() {
  if (!wheelPulse) return;
  wheelPulse.classList.remove('color-wheel__pulse--active');
  void wheelPulse.offsetWidth;
  wheelPulse.classList.add('color-wheel__pulse--active');
}

function setSelectedHue(hue, { pulse = false, updateInput = true } = {}) {
  selectedHue = ((hue % 360) + 360) % 360;
  applyAdaptiveTheme(selectedHue);
  updateColorLabels(selectedHue);

  if (updateInput) {
    const profile = hueToProfile(selectedHue);
    colorInput.value = profile.name;
  }

  if (pulse) triggerWheelPulse();
}

// ---------------------------------------------------------------------------
// Color wheel
// ---------------------------------------------------------------------------

function drawColorWheel() {
  if (!wheelCtx || !wheelSize) return;

  const cx = wheelCenter;
  const cy = wheelCenter;
  const imageData = wheelCtx.createImageData(wheelSize, wheelSize);
  const data = imageData.data;

  for (let y = 0; y < wheelSize; y++) {
    for (let x = 0; x < wheelSize; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist >= wheelInnerRadius && dist <= wheelOuterRadius) {
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const hue = (angle + 90 + 360) % 360;
        const sat = 70 + ((dist - wheelInnerRadius) / (wheelOuterRadius - wheelInnerRadius)) * 20;
        const hex = hslToHex(hue, sat, 52);
        const { r, g, b } = hexToRgb(hex);
        const idx = (y * wheelSize + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
  }

  wheelCtx.putImageData(imageData, 0, 0);

  // Selection indicator
  const indicatorAngle = ((selectedHue - 90) * Math.PI) / 180;
  const indicatorDist = (wheelInnerRadius + wheelOuterRadius) / 2;
  const ix = cx + Math.cos(indicatorAngle) * indicatorDist;
  const iy = cy + Math.sin(indicatorAngle) * indicatorDist;

  wheelCtx.beginPath();
  wheelCtx.arc(ix, iy, 10, 0, Math.PI * 2);
  wheelCtx.fillStyle = '#ffffff';
  wheelCtx.fill();
  wheelCtx.lineWidth = 3;
  wheelCtx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  wheelCtx.stroke();

  wheelCtx.beginPath();
  wheelCtx.arc(ix, iy, 6, 0, Math.PI * 2);
  wheelCtx.fillStyle = hslToHex(selectedHue, 75, 52);
  wheelCtx.fill();
}

function resizeColorWheel() {
  const rect = colorWheelCanvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  wheelSize = Math.floor(rect.width * dpr);
  wheelCenter = wheelSize / 2;
  wheelInnerRadius = wheelSize * 0.28;
  wheelOuterRadius = wheelSize * 0.46;

  colorWheelCanvas.width = wheelSize;
  colorWheelCanvas.height = wheelSize;
  wheelCtx = colorWheelCanvas.getContext('2d');
  drawColorWheel();
}

function getHueFromEvent(event) {
  const rect = colorWheelCanvas.getBoundingClientRect();
  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  const clientY = event.touches ? event.touches[0].clientY : event.clientY;
  const x = (clientX - rect.left) * (colorWheelCanvas.width / rect.width);
  const y = (clientY - rect.top) * (colorWheelCanvas.height / rect.height);
  const dx = x - wheelCenter;
  const dy = y - wheelCenter;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < wheelInnerRadius || dist > wheelOuterRadius) return null;

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (angle + 90 + 360) % 360;
}

function handleWheelInteraction(event) {
  const hue = getHueFromEvent(event);
  if (hue === null) return;
  setSelectedHue(hue, { pulse: true, updateInput: true });
  drawColorWheel();
}

function initColorWheel() {
  if (!colorWheelCanvas) return;

  resizeColorWheel();
  setSelectedHue(DEFAULT_HUE, { updateInput: false });
  drawColorWheel();

  const startDrag = (e) => {
    isDragging = true;
    handleWheelInteraction(e);
    e.preventDefault();
  };

  const moveDrag = (e) => {
    if (!isDragging) return;
    handleWheelInteraction(e);
    e.preventDefault();
  };

  const endDrag = () => { isDragging = false; };

  colorWheelCanvas.addEventListener('mousedown', startDrag);
  colorWheelCanvas.addEventListener('mousemove', moveDrag);
  window.addEventListener('mouseup', endDrag);

  colorWheelCanvas.addEventListener('touchstart', startDrag, { passive: false });
  colorWheelCanvas.addEventListener('touchmove', moveDrag, { passive: false });
  window.addEventListener('touchend', endDrag);

  colorWheelCanvas.addEventListener('keydown', (e) => {
    let delta = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = 5;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -5;
    if (delta !== 0) {
      e.preventDefault();
      setSelectedHue(selectedHue + delta, { pulse: true });
      drawColorWheel();
    }
  });

  window.addEventListener('resize', () => {
    resizeColorWheel();
    drawColorWheel();
  });
}

// ---------------------------------------------------------------------------
// iTunes API & UI
// ---------------------------------------------------------------------------

function buildSearchUrl(term) {
  const params = new URLSearchParams({
    term,
    entity: 'song',
    limit: String(RESULT_LIMIT),
  });
  return `${ITUNES_API}?${params.toString()}`;
}

function upgradeArtworkUrl(url) {
  if (!url) return '';
  return url
    .replace(/100x100bb\.jpg/i, '500x500bb.jpg')
    .replace(/100x100(-\d+)?\.jpg/i, '500x500bb.jpg');
}

function clearStatus() {
  statusEl.innerHTML = '';
  statusEl.className = 'status';
}

function setButtonsDisabled(disabled) {
  searchBtn.disabled = disabled;
  wheelSearchBtn.disabled = disabled;
}

function showLoading() {
  clearStatus();
  resultsGrid.classList.add('results-grid--hidden');
  resultsGrid.innerHTML = '';

  const spinner = document.createElement('div');
  spinner.className = 'loading-spinner';
  spinner.setAttribute('role', 'status');
  spinner.setAttribute('aria-label', 'Loading songs');
  statusEl.appendChild(spinner);

  setButtonsDisabled(true);
}

function showEmpty(label) {
  clearStatus();
  resultsGrid.classList.add('results-grid--hidden');
  resultsGrid.innerHTML = '';
  featuredCard.classList.add('song-card--hidden');

  const msg = document.createElement('p');
  msg.className = 'empty-state';
  msg.textContent = `No songs found for "${label}". Try another hue or color name.`;
  statusEl.appendChild(msg);

  setButtonsDisabled(false);
}

function showError(message) {
  clearStatus();
  resultsGrid.classList.add('results-grid--hidden');
  resultsGrid.innerHTML = '';
  featuredCard.classList.add('song-card--hidden');

  const msg = document.createElement('p');
  msg.className = 'error-state';
  msg.textContent = message;
  statusEl.appendChild(msg);

  setButtonsDisabled(false);
}

function showFeaturedSong(song, isNew = false) {
  const title = song.trackName || 'Unknown Track';
  const artist = song.artistName || 'Unknown Artist';
  const link = song.trackViewUrl || song.collectionViewUrl || '#';
  const artworkSrc = upgradeArtworkUrl(song.artworkUrl100);

  featuredArtwork.src = artworkSrc;
  featuredArtwork.alt = `${title} cover art`;
  featuredArtwork.onerror = () => {
    featuredArtwork.src = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">' +
      '<rect fill="#333" width="500" height="500"/>' +
      '<text fill="#888" font-family="sans-serif" font-size="24" x="50%" y="50%" text-anchor="middle" dy=".3em">No Art</text>' +
      '</svg>'
    );
  };

  featuredTitle.textContent = title;
  featuredTitle.title = title;
  featuredArtist.textContent = artist;
  featuredArtist.title = artist;
  featuredLink.href = link;

  featuredCard.classList.remove('song-card--hidden');
  if (isNew) {
    featuredCard.classList.remove('song-card--enter');
    void featuredCard.offsetWidth;
    featuredCard.classList.add('song-card--enter');
  }
}

function createSongCardMini(song, index) {
  const title = song.trackName || 'Unknown Track';
  const artist = song.artistName || 'Unknown Artist';
  const artworkSrc = upgradeArtworkUrl(song.artworkUrl100);

  const card = document.createElement('article');
  card.className = 'song-card-mini' + (index === 0 ? ' song-card-mini--active' : '');
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', `${title} by ${artist}`);

  const artworkDiv = document.createElement('div');
  artworkDiv.className = 'song-card-mini__artwork';

  const img = document.createElement('img');
  img.src = artworkSrc;
  img.alt = '';
  img.loading = 'lazy';
  img.onerror = () => {
    img.src = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">' +
      '<rect fill="#333" width="500" height="500"/>' +
      '</svg>'
    );
  };
  artworkDiv.appendChild(img);

  const body = document.createElement('div');
  body.className = 'song-card-mini__body';

  const titleEl = document.createElement('h3');
  titleEl.className = 'song-card-mini__title';
  titleEl.textContent = title;
  titleEl.title = title;

  const artistEl = document.createElement('p');
  artistEl.className = 'song-card-mini__artist';
  artistEl.textContent = artist;
  artistEl.title = artist;

  body.append(titleEl, artistEl);
  card.append(artworkDiv, body);

  const selectSong = () => {
    document.querySelectorAll('.song-card-mini--active').forEach((el) => {
      el.classList.remove('song-card-mini--active');
    });
    card.classList.add('song-card-mini--active');
    showFeaturedSong(song, true);
  };

  card.addEventListener('click', selectSong);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectSong();
    }
  });

  return card;
}

function renderSongs(songs) {
  clearStatus();
  resultsGrid.innerHTML = '';
  resultsGrid.classList.remove('results-grid--hidden');
  currentSongs = songs;

  if (songs.length > 0) {
    showFeaturedSong(songs[0], true);
  }

  songs.forEach((song, index) => {
    resultsGrid.appendChild(createSongCardMini(song, index));
  });

  setButtonsDisabled(false);
}

async function searchByHue(hue) {
  const profile = hueToProfile(hue);
  setSelectedHue(hue, { updateInput: true });
  drawColorWheel();
  await searchSongs(profile.search, profile.name);
}

async function searchSongs(searchTerm, displayLabel) {
  if (!searchTerm.trim()) return;

  showLoading();

  try {
    const response = await fetch(buildSearchUrl(searchTerm));

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!data.results?.length) {
      showEmpty(displayLabel || searchTerm);
      return;
    }

    renderSongs(data.results);
  } catch (error) {
    showError('Could not reach iTunes. Check your connection and try again.');
    console.error('iTunes API error:', error);
  }
}

async function searchFromText(input) {
  const { searchTerm, hue, colorName, mood } = resolveColorQuery(input);
  setSelectedHue(hue, { updateInput: false });
  drawColorWheel();
  if (colorMoodEl) colorMoodEl.textContent = mood;
  if (colorNameEl) colorNameEl.textContent = colorName;
  await searchSongs(searchTerm, colorName);
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = colorInput.value.trim();
  if (value) searchFromText(value);
});

wheelSearchBtn.addEventListener('click', () => {
  searchByHue(selectedHue);
});

initColorWheel();
applyAdaptiveTheme(DEFAULT_HUE);
