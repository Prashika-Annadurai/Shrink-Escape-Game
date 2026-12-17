export const CANVAS_WIDTH = 1000;
export const CANVAS_HEIGHT = 600;

export const TOTAL_LEVELS = 5;

export const GAME_STATES = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
});

export const RENDER_LAYERS = Object.freeze({
  BACKGROUND: 'BACKGROUND',
  MIDGROUND: 'MIDGROUND',
  PLATFORMS: 'PLATFORMS',
  OBSTACLES: 'OBSTACLES',
  OBJECTS: 'OBJECTS',
  PLAYER: 'PLAYER',
  FOREGROUND: 'FOREGROUND',
  UI: 'UI',
});

export const LAYER_ORDER = Object.freeze([
  RENDER_LAYERS.BACKGROUND,
  RENDER_LAYERS.MIDGROUND,
  RENDER_LAYERS.PLATFORMS,
  RENDER_LAYERS.OBSTACLES,
  RENDER_LAYERS.OBJECTS,
  RENDER_LAYERS.PLAYER,
  RENDER_LAYERS.FOREGROUND,
  RENDER_LAYERS.UI,
]);

export const PALETTE = Object.freeze({
  bgTop: '#08101e',
  bgMid: '#0d192c',
  bgBottom: '#060a12',
  gridPrimary: 'rgba(56, 189, 248, 0.075)',
  gridSecondary: 'rgba(148, 163, 184, 0.035)',
  accentCyan: '#38bdf8',
  accentIndigo: '#818cf8',
  accentEmerald: '#34d399',
  textPrimary: '#f1f5f9',
  textMuted: '#94a3b8',
});
