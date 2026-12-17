import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_STATES, RENDER_LAYERS } from './core/constants.js';
import { GameLoop } from './core/gameLoop.js';
import { StateManager } from './core/stateManager.js';
import { LevelRegistry } from './levels/levelRegistry.js';
import { Renderer } from './rendering/renderer.js';
import { RenderScene } from './rendering/scene.js';
import { GameBackground } from './ui/background.js';
import { LoadingScreen } from './ui/loadingScreen.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  const renderer = new Renderer(canvas, {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
  });

  const scene = new RenderScene();
  const stateManager = new StateManager(GAME_STATES.LOADING);
  const levelRegistry = new LevelRegistry();
  const background = new GameBackground();

  const loadingScreen = new LoadingScreen({
    onComplete: () => {
      stateManager.setState(GAME_STATES.READY);
    },
  });

  const syncSceneForState = (state) => {
    scene.clear();
    if (state === GAME_STATES.LOADING) {
      scene.add(RENDER_LAYERS.UI, loadingScreen);
    } else {
      scene.add(RENDER_LAYERS.BACKGROUND, background);
    }
  };

  syncSceneForState(stateManager.state);
  stateManager.onChange((nextState) => syncSceneForState(nextState));

  const gameLoop = new GameLoop({
    update: (deltaTime) => {
      scene.update(deltaTime);
    },
    render: (deltaTime) => {
      renderer.renderScene(scene, deltaTime, {
        fps: Math.round(gameLoop.fps),
      });
    },
  });

  // Expose read-only engine diagnostics for verification without polluting gameplay
  window.__SHRINK_ESCAPE__ = Object.freeze({
    canvasSize: { width: renderer.logicalWidth, height: renderer.logicalHeight },
    getState: () => stateManager.state,
    getFps: () => Math.round(gameLoop.fps),
    getFrameCount: () => renderer.frameCount,
    levelCount: levelRegistry.getAllConfigs().length,
  });

  gameLoop.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
