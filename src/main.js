import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_STATES } from './core/constants.js';
import { GameLoop } from './core/gameLoop.js';
import { StateManager } from './core/stateManager.js';
import { LevelRegistry } from './levels/levelRegistry.js';
import { GameBackground } from './ui/background.js';
import { LoadingScreen } from './ui/loadingScreen.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context.');
  }

  const stateManager = new StateManager(GAME_STATES.LOADING);
  const levelRegistry = new LevelRegistry();
  const background = new GameBackground();
  const loadingScreen = new LoadingScreen({
    onComplete: () => {
      stateManager.setState(GAME_STATES.READY);
    },
  });

  const gameLoop = new GameLoop({
    update: (deltaTime) => {
      if (stateManager.is(GAME_STATES.LOADING)) {
        loadingScreen.update(deltaTime);
      } else {
        background.update(deltaTime);
      }
    },
    render: () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      if (stateManager.is(GAME_STATES.LOADING)) {
        loadingScreen.render(ctx);
      } else {
        background.render(ctx);
      }
    },
  });

  // Expose read-only engine diagnostics for verification without polluting gameplay
  window.__SHRINK_ESCAPE__ = Object.freeze({
    canvasSize: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    getState: () => stateManager.state,
    levelCount: levelRegistry.getAllConfigs().length,
  });

  gameLoop.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
