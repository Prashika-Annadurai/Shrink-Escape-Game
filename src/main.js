import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_STATES,
  RENDER_LAYERS,
  TOTAL_LEVELS,
} from './core/constants.js';
import { GameLoop } from './core/gameLoop.js';
import { InputManager } from './core/inputManager.js';
import { StateManager } from './core/stateManager.js';
import { Player, PLAYER_FORMS } from './entities/player.js';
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

  const background = new GameBackground({ showTitle: false });
  let activeLevel = null;
  let player = null;
  let hud = null;

  const syncSceneForState = (state) => {
    scene.clear();
    if (state === GAME_STATES.LOADING) {
      scene.add(RENDER_LAYERS.UI, loadingScreen);
      return;
    }

    scene.add(RENDER_LAYERS.BACKGROUND, background);
    activeLevel.mountToScene(scene);
    scene.add(RENDER_LAYERS.PLAYER, {
      update: (deltaTime) => {
        const solidColliders = activeLevel.getSolidCollidersForForm(player.form);
        player.update(deltaTime, input, solidColliders, {
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          clampBottom: !activeLevel.allowFallOut,
        });
        activeLevel.update(deltaTime, player);

        if (activeLevel.portalReached && activeLevel.id < TOTAL_LEVELS) {
          loadLevel(activeLevel.id + 1);
        }
      },
      render: (ctx) => player.render(ctx),
    });
    scene.add(RENDER_LAYERS.UI, hud);
  };

  const loadLevel = (levelId) => {
    if (activeLevel) {
      activeLevel.destroy();
    }
    activeLevel = levelRegistry.createLevel(levelId);
    activeLevel.init();

    if (activeLevel.theme) {
      background.setTheme(activeLevel.theme);
    } else {
      background.setAccentColor(activeLevel.accentColor);
    }

    player = new Player({
      x: activeLevel.spawn.x,
      y: activeLevel.spawn.y,
      initialForm: PLAYER_FORMS.LARGE,
    });
    hud = new GameHUD({ player, level: activeLevel });

    if (!stateManager.is(GAME_STATES.LOADING)) {
      syncSceneForState(stateManager.state);
    }
  };

  const loadingScreen = new LoadingScreen({
    onComplete: () => {
      stateManager.setState(GAME_STATES.READY);
    },
  });

  loadLevel(1);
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

  // Expose read-only engine diagnostics & level switcher for testing
  window.__SHRINK_ESCAPE__ = Object.freeze({
    canvasSize: { width: renderer.logicalWidth, height: renderer.logicalHeight },
    getState: () => stateManager.state,
    getFps: () => Math.round(gameLoop.fps),
    getFrameCount: () => renderer.frameCount,
    loadLevel: (id) => loadLevel(id),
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
      name: activeLevel.name,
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
