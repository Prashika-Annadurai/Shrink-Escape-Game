import { SoundEffects } from './audio/soundEffects.js';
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
import { LevelCompleteScreen } from './ui/levelCompleteScreen.js';
import { LevelIntro } from './ui/levelIntro.js';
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
  const sfx = new SoundEffects();
  const stateManager = new StateManager(GAME_STATES.LOADING);
  const levelRegistry = new LevelRegistry();

  const background = new GameBackground({ showTitle: false });
  let activeLevel = null;
  let player = null;
  let hud = null;
  let levelIntro = null;
  let completeScreen = null;

  const advanceToNextLevel = () => {
    const nextId = activeLevel.id < TOTAL_LEVELS ? activeLevel.id + 1 : 1;
    loadLevel(nextId);
    stateManager.setState(GAME_STATES.PLAYING);
  };

  const replayCurrentLevel = () => {
    loadLevel(activeLevel.id);
    stateManager.setState(GAME_STATES.PLAYING);
  };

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
        if (state === GAME_STATES.LEVEL_COMPLETE) {
          if (input.consumeConfirmPress()) {
            advanceToNextLevel();
          } else if (input.consumeRestartPress()) {
            replayCurrentLevel();
          }
          return;
        }

        if (input.consumeRestartPress()) {
          replayCurrentLevel();
          return;
        }

        activeLevel.carryPlayerOnPlatforms(player);
        const solidColliders = activeLevel.getSolidCollidersForForm(player.form);
        player.update(deltaTime, input, solidColliders, {
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          clampBottom: !activeLevel.allowFallOut,
        });
        activeLevel.update(deltaTime, player, input);

        if (activeLevel.portalReached && !stateManager.is(GAME_STATES.LEVEL_COMPLETE)) {
          stateManager.setState(GAME_STATES.LEVEL_COMPLETE);
        }
      },
      render: (ctx) => player.render(ctx),
    });

    scene.add(RENDER_LAYERS.UI, hud);
    if (levelIntro && state !== GAME_STATES.LEVEL_COMPLETE) {
      scene.add(RENDER_LAYERS.UI, levelIntro);
    }
    if (state === GAME_STATES.LEVEL_COMPLETE && completeScreen) {
      scene.add(RENDER_LAYERS.UI, completeScreen);
    }
  };

  const loadLevel = (levelId) => {
    if (activeLevel) {
      activeLevel.destroy();
    }
    activeLevel = levelRegistry.createLevel(levelId);
    activeLevel.init();
    activeLevel.setCallbacks({
      onCollect: () => {
        sfx.playCollect();
      },
      onCheckpoint: () => {
        sfx.playCheckpoint();
      },
      onTargetActivate: () => {
        sfx.playCheckpoint();
      },
      onTargetsLocked: () => {
        sfx.playPortalComplete();
        renderer.triggerShake(3, 0.14);
      },
      onPrismRotate: () => {
        sfx.playJump();
      },
      onReceiverActivate: () => {
        sfx.playCheckpoint();
      },
      onCircuitSwitch: () => {
        sfx.playCheckpoint();
      },
      onCircuitError: () => {
        sfx.playBlocked();
        renderer.triggerShake(3.5, 0.14);
      },
      onAllNodesPowered: () => {
        sfx.playPortalComplete();
        renderer.triggerShake(3, 0.14);
      },
      onRecover: (reason) => {
        if (reason === 'HAZARD HIT!') {
          sfx.playBlocked();
        }
        renderer.triggerShake(4.5, 0.18);
      },
      onPortalComplete: () => {
        sfx.playPortalComplete();
        renderer.triggerShake(3, 0.14);
      },
    });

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
    player.setCallbacks({
      onJump: () => sfx.playJump(),
      onTransform: (newForm) => {
        sfx.playTransform(newForm === PLAYER_FORMS.TINY);
        renderer.triggerShake(3.5, 0.12);
      },
      onBlocked: () => {
        sfx.playBlocked();
        renderer.triggerShake(5, 0.16);
      },
    });

    hud = new GameHUD({ player, level: activeLevel });
    levelIntro = new LevelIntro({ level: activeLevel });
    completeScreen = new LevelCompleteScreen({
      level: activeLevel,
      onNextLevel: advanceToNextLevel,
      onReplay: replayCurrentLevel,
    });

    if (!stateManager.is(GAME_STATES.LOADING)) {
      syncSceneForState(stateManager.state);
    }
  };

  canvas.addEventListener('click', (event) => {
    if (!stateManager.is(GAME_STATES.LEVEL_COMPLETE) || !completeScreen) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const clickX = (event.clientX - rect.left) * scaleX;
    const clickY = (event.clientY - rect.top) * scaleY;
    completeScreen.handleClick(clickX, clickY);
  });

  const loadingScreen = new LoadingScreen({
    onComplete: () => {
      stateManager.setState(GAME_STATES.PLAYING);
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
      score: activeLevel.getScoreBreakdown(),
    }),
    levelCount: levelRegistry.getAllConfigs().length,
  });

  gameLoop.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
