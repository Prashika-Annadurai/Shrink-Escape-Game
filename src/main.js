import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_STATES, RENDER_LAYERS } from './core/constants.js';
import { GameLoop } from './core/gameLoop.js';
import { InputManager } from './core/inputManager.js';
import { StateManager } from './core/stateManager.js';
import { Player } from './entities/player.js';
import { LevelRegistry } from './levels/levelRegistry.js';
import { Renderer } from './rendering/renderer.js';
import { RenderScene } from './rendering/scene.js';
import { GameBackground } from './ui/background.js';
import { GameHUD } from './ui/hud.js';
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
  const input = new InputManager(window);
  const stateManager = new StateManager(GAME_STATES.LOADING);
  const levelRegistry = new LevelRegistry();
  const activeLevel = levelRegistry.createLevel(1);
  activeLevel.init();

  const background = new GameBackground({
    accentColor: activeLevel.accentColor,
    showTitle: false,
  });

  const player = new Player({ x: 76, y: 508 });
  const hud = new GameHUD({ player, level: activeLevel });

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
      activeLevel.mountToScene(scene);
      scene.add(RENDER_LAYERS.PLAYER, {
        update: (deltaTime) => {
          const solidColliders = activeLevel.getSolidCollidersForForm(player.form);
          player.update(deltaTime, input, solidColliders);
          activeLevel.update(deltaTime, player);
        },
        render: (ctx) => player.render(ctx),
      });
      scene.add(RENDER_LAYERS.UI, hud);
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

  // Expose read-only engine diagnostics for verification
  window.__SHRINK_ESCAPE__ = Object.freeze({
    canvasSize: { width: renderer.logicalWidth, height: renderer.logicalHeight },
    getState: () => stateManager.state,
    getFps: () => Math.round(gameLoop.fps),
    getFrameCount: () => renderer.frameCount,
    getPlayerState: () => ({
      form: player.form,
      x: Math.round(player.x),
      y: Math.round(player.y),
      width: player.width,
      height: player.height,
      vx: Math.round(player.vx),
      vy: Math.round(player.vy),
      isGrounded: player.isGrounded,
      animState: player.animState,
    }),
    getLevelState: () => ({
      id: activeLevel.id,
      collectedCount: activeLevel.collectedCount,
      totalCollectibles: activeLevel.totalCollectibles,
      portalUnlocked: activeLevel.isPortalUnlocked,
      portalReached: activeLevel.portalReached,
    }),
    levelCount: levelRegistry.getAllConfigs().length,
  });

  gameLoop.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
