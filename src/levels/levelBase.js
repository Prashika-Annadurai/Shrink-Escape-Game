import { CANVAS_HEIGHT, PALETTE, RENDER_LAYERS } from '../core/constants.js';
import { isColliderSolidForForm, overlapsAABB, overlapsCircleAABB } from '../physics/physics.js';
import { drawGameObject, drawHintBadge, drawObstacle, drawPlatform } from '../rendering/drawUtils.js';
import { activateCircuitSwitch, getNextExpectedOrder, renderConductors } from './circuits.js';
import { OPTICAL_DIRECTIONS, traceOpticalBeams } from './optics.js';

const HAZARD_TYPES = new Set(['ventBlade', 'timedLaser', 'electricBarrier', 'hazard']);

/**
 * Base contract for all playable levels in SHRINK ESCAPE.
 * Supports moving platforms, moving/timed hazards, timed barriers, dual targets,
 * optical beam/prism puzzles, checkpoints, fall recovery, and scoring.
 */
export class LevelBase {
  constructor(config) {
    if (!config || typeof config.id !== 'number') {
      throw new Error('LevelBase requires a valid level config with a numeric id.');
    }

    this.id = config.id;
    this.name = config.name;
    this.subtitle = config.subtitle ?? '';
    this.accentColor = config.accentColor ?? '#38bdf8';
    this.scaleRange = config.scaleRange ?? { min: 0.25, max: 1.0 };
    this.theme = config.theme ?? null;
    this.spawn = config.spawn ? { ...config.spawn } : { x: 56, y: 508 };
    this.allowFallOut = Boolean(config.allowFallOut);

    this.config = config;
    this.platforms = [];
    this.obstacles = [];
    this.objects = [];
    this.collectibles = [];
    this.targets = [];
    this.emitters = [];
    this.prisms = [];
    this.receivers = [];
    this.beamSegments = [];
    this.circuitSwitches = [];
    this.conductors = [];
    this.powerNodes = [];
    this.checkpoints = [];
    this.hints = [];
    this.effects = [];
    this.portal = null;

    this.activeSpawn = { x: this.spawn.x, bottomY: this.spawn.y + 48 };
    this.collectedCount = 0;
    this.targetsLocked = false;
    this.portalReached = false;
    this.recoveryCount = 0;
    this.elapsedTime = 0;
    this.nearbyPrismId = null;
    this.playerForm = 'large';
    this.initialized = false;

    this.callbacks = {};
  }

  setCallbacks(callbacks = {}) {
    this.callbacks = callbacks;
  }

  init() {
    this.platforms = this.config.platforms
      ? this.config.platforms.map((p) => ({
          ...p,
          baseX: p.x,
          baseY: p.y,
          dx: 0,
          dy: 0,
        }))
      : [];
    this.obstacles = this.config.obstacles
      ? this.config.obstacles.map((o) => ({
          ...o,
          baseX: o.x,
          baseY: o.y,
          active:
            o.type !== 'timedLaser' &&
            o.type !== 'timedBarrier' &&
            o.type !== 'electricBarrier',
          warning: false,
        }))
      : [];
    this.objects = this.config.objects ? this.config.objects.map((obj) => ({ ...obj })) : [];
    this.collectibles = this.config.collectibles
      ? this.config.collectibles.map((c) => ({
          radius: 11,
          collected: false,
          ...c,
          type: 'collectible',
        }))
      : [];
    this.targets = this.config.targets
      ? this.config.targets.map((t) => ({
          radius: 15,
          linkDuration: 12,
          activeTimer: 0,
          locked: false,
          ...t,
          type: 'target',
        }))
      : [];
    this.emitters = this.config.emitters ? this.config.emitters.map((e) => ({ ...e })) : [];
    this.prisms = this.config.prisms
      ? this.config.prisms.map((pr) => ({
          radius: 18,
          dirIndex: 0,
          ...pr,
          type: 'prism',
        }))
      : [];
    this.receivers = this.config.receivers
      ? this.config.receivers.map((r) => ({
          radius: 16,
          activated: false,
          ...r,
          type: 'receiver',
        }))
      : [];
    this.beamSegments = [];
    this.circuitSwitches = this.config.circuitSwitches
      ? this.config.circuitSwitches.map((sw) => ({
          radius: 14,
          activated: false,
          errorCooldown: 0,
          ...sw,
          type: 'circuitSwitch',
        }))
      : [];
    this.conductors = this.config.conductors
      ? this.config.conductors.map((c) => ({ powered: false, ...c }))
      : [];
    this.powerNodes = this.config.powerNodes
      ? this.config.powerNodes.map((n) => ({
          radius: 16,
          powered: false,
          ...n,
          type: 'powerNode',
        }))
      : [];
    this.checkpoints = this.config.checkpoints
      ? this.config.checkpoints.map((cp) => ({
          radius: 20,
          activated: false,
          ...cp,
          type: 'checkpoint',
        }))
      : [];
    this.hints = this.config.hints ? this.config.hints.map((h) => ({ ...h })) : [];
    this.effects = [];
    this.portal = this.config.portal
      ? { radius: 22, ...this.config.portal, type: 'portal' }
      : null;

    this.activeSpawn = { x: this.spawn.x, bottomY: this.spawn.y + 48 };
    this.collectedCount = 0;
    this.targetsLocked = this.targets.length === 0;
    this.portalReached = false;
    this.recoveryCount = 0;
    this.elapsedTime = 0;
    this.nearbyPrismId = null;
    this.initialized = true;

    this.recomputeOpticalBeams();
  }

  get totalCollectibles() {
    return this.collectibles.length;
  }

  get totalTargets() {
    return this.targets.length;
  }

  get activeTargetsCount() {
    return this.targets.filter((t) => t.locked || t.activeTimer > 0).length;
  }

  get areTargetsComplete() {
    return this.targets.length === 0 || this.targetsLocked;
  }

  get totalReceivers() {
    return this.receivers.length;
  }

  get activeReceiversCount() {
    return this.receivers.filter((r) => r.activated).length;
  }

  get areReceiversComplete() {
    return this.receivers.length === 0 || this.receivers.every((r) => r.activated);
  }

  get totalNodes() {
    return this.powerNodes.length;
  }

  get poweredNodesCount() {
    return this.powerNodes.filter((n) => n.powered).length;
  }

  get areNodesComplete() {
    return this.powerNodes.length === 0 || this.powerNodes.every((n) => n.powered);
  }

  get isPortalUnlocked() {
    return (
      this.collectedCount >= this.totalCollectibles &&
      this.areTargetsComplete &&
      this.areReceiversComplete &&
      this.areNodesComplete
    );
  }

  getScoreBreakdown() {
    const coresScore = this.collectedCount * 100;
    const targetsScore = this.totalTargets > 0 && this.targetsLocked ? 200 : 0;
    const receiversScore = this.totalReceivers > 0 && this.areReceiversComplete ? 250 : 0;
    const nodesScore = this.totalNodes > 0 && this.areNodesComplete ? 250 : 0;
    const timeBonus = Math.max(0, Math.round(450 - this.elapsedTime * 8));
    const noFallBonus = this.recoveryCount === 0 ? 150 : 0;
    return {
      coresScore,
      targetsScore,
      receiversScore,
      nodesScore,
      timeBonus,
      noFallBonus,
      total: coresScore + targetsScore + receiversScore + nodesScore + timeBonus + noFallBonus,
      elapsedTime: this.elapsedTime,
    };
  }

  getSolidCollidersForForm(form) {
    const activeObstacles = this.obstacles.filter((obstacle) => {
      if (HAZARD_TYPES.has(obstacle.type)) return false;
      if (obstacle.type === 'timedBarrier' && !obstacle.active) return false;
      return isColliderSolidForForm(obstacle, form);
    });
    return [...this.platforms, ...activeObstacles];
  }

  recomputeOpticalBeams() {
    if (this.emitters.length === 0) {
      this.beamSegments = [];
      return;
    }

    const prevActivated = new Map(this.receivers.map((r) => [r.id, r.activated]));
    const beamBlockers = [
      ...this.platforms,
      ...this.obstacles.filter(
        (o) => o.type === 'wall' || (o.type === 'timedBarrier' && o.active)
      ),
    ];

    this.beamSegments = traceOpticalBeams(
      this.emitters,
      this.prisms,
      this.receivers,
      beamBlockers
    );

    for (const r of this.receivers) {
      if (r.activated && !prevActivated.get(r.id)) {
        this.spawnBurstFeedback(r.x, r.y, PALETTE.accentEmerald, `${r.label || 'RECV'} LINKED!`);
        this.callbacks.onReceiverActivate?.(r);
      }
    }
  }

  rotatePrism(prism) {
    prism.dirIndex = (prism.dirIndex + 1) % OPTICAL_DIRECTIONS.length;
    this.spawnBurstFeedback(prism.x, prism.y, '#a78bfa', 'ROTATED');
    this.recomputeOpticalBeams();
    this.callbacks.onPrismRotate?.(prism);
  }

  carryPlayerOnPlatforms(player) {
    if (!player || !player.isGrounded) {
      return;
    }
    const playerBottom = player.y + player.height;
    for (const plat of this.platforms) {
      if (plat.dx === 0 && plat.dy === 0) {
        continue;
      }
      const onTop = Math.abs(playerBottom - plat.y) <= 3;
      const horizOverlap =
        player.x + player.width > plat.x && player.x < plat.x + plat.width;
      if (onTop && horizOverlap) {
        player.x += plat.dx;
        player.y += plat.dy;
        break;
      }
    }
  }

  spawnBurstFeedback(x, y, color, label) {
    this.effects.push({
      kind: 'ring',
      x,
      y,
      radius: 6,
      maxRadius: 34,
      life: 0,
      duration: 0.35,
      color,
    });

    for (let i = 0; i < 12; i += 1) {
      const angle = (Math.PI * 2 * i) / 12;
      const speed = 55 + (i % 3) * 28;
      this.effects.push({
        kind: 'particle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 2.2,
        life: 0,
        duration: 0.42,
        color,
      });
    }

    if (label) {
      this.effects.push({
        kind: 'text',
        x,
        y: y - 10,
        vy: -36,
        label,
        life: 0,
        duration: 0.85,
        color,
      });
    }
  }

  recoverPlayer(player, reason = 'RECOVERED') {
    player.x = this.activeSpawn.x;
    player.y = this.activeSpawn.bottomY - player.height;
    player.vx = 0;
    player.vy = 0;
    player.isGrounded = false;
    player.isJumping = false;
    this.recoveryCount += 1;

    if (typeof player.spawnTransformEffects === 'function') {
      player.spawnTransformEffects(reason === 'HAZARD HIT!' ? '#f87171' : this.accentColor);
    }
    this.spawnBurstFeedback(
      player.x + player.width / 2,
      player.y + player.height / 2,
      reason === 'HAZARD HIT!' ? '#f87171' : this.accentColor,
      reason
    );
    this.callbacks.onRecover?.(reason);
  }

  updateDynamicEntities(deltaTime) {
    for (const p of this.platforms) {
      if (!p.moveAxis) {
        p.dx = 0;
        p.dy = 0;
        continue;
      }
      const prevX = p.x;
      const prevY = p.y;
      const offset =
        Math.sin(this.elapsedTime * (p.moveSpeed ?? 1.5) + (p.phaseOffset ?? 0)) *
        (p.moveRange ?? 60);
      if (p.moveAxis === 'x') {
        p.x = p.baseX + offset;
      } else if (p.moveAxis === 'y') {
        p.y = p.baseY + offset;
      }
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }

    let barrierChanged = false;
    for (const obs of this.obstacles) {
      if (obs.moveAxis) {
        const offset =
          Math.sin(this.elapsedTime * (obs.moveSpeed ?? 1.8) + (obs.phaseOffset ?? 0)) *
          (obs.moveRange ?? 60);
        if (obs.moveAxis === 'x') {
          obs.x = obs.baseX + offset;
        } else if (obs.moveAxis === 'y') {
          obs.y = obs.baseY + offset;
        }
      }

      if (
        obs.type === 'timedLaser' ||
        obs.type === 'timedBarrier' ||
        obs.type === 'electricBarrier'
      ) {
        const cycle = obs.cycleDuration ?? 3.2;
        const activeStart = obs.activeStart ?? 1.6;
        const activeEnd = obs.activeEnd ?? 2.8;
        const warnDuration = obs.warningDuration ?? 0.6;
        const t = (this.elapsedTime + (obs.phaseOffset ?? 0)) % cycle;

        const prevActive = obs.active;
        obs.active = t >= activeStart && t <= activeEnd;
        obs.warning = !obs.active && t >= activeStart - warnDuration && t < activeStart;
        if (obs.type === 'timedBarrier' && prevActive !== obs.active) {
          barrierChanged = true;
        }
      }
    }

    if (barrierChanged && this.emitters.length > 0) {
      this.recomputeOpticalBeams();
    }

    if (!this.targetsLocked && this.targets.length > 0) {
      for (const target of this.targets) {
        if (target.activeTimer > 0) {
          target.activeTimer = Math.max(0, target.activeTimer - deltaTime);
        }
      }
    }
  }

  update(deltaTime, player, input = null) {
    if (!this.portalReached) {
      this.elapsedTime += deltaTime;
    }

    this.updateDynamicEntities(deltaTime);

    for (let i = this.effects.length - 1; i >= 0; i -= 1) {
      const fx = this.effects[i];
      fx.life += deltaTime;
      if (fx.life >= fx.duration) {
        this.effects.splice(i, 1);
        continue;
      }
      if (fx.kind === 'particle') {
        fx.x += fx.vx * deltaTime;
        fx.y += fx.vy * deltaTime;
      } else if (fx.kind === 'text') {
        fx.y += fx.vy * deltaTime;
      }
    }

    if (!player) {
      return;
    }

    this.playerForm = player.form;

    if (this.allowFallOut && player.y > CANVAS_HEIGHT + 20) {
      this.recoverPlayer(player, 'RECOVERED');
    }

    for (const obs of this.obstacles) {
      if (HAZARD_TYPES.has(obs.type) && obs.active && overlapsAABB(player, obs)) {
        this.recoverPlayer(player, 'HAZARD HIT!');
        break;
      }
    }

    // Check nearby prism for [F] rotation
    this.nearbyPrismId = null;
    if (this.prisms.length > 0) {
      const px = player.x + player.width / 2;
      const py = player.y + player.height / 2;
      let nearest = null;
      let bestDistSq = 56 * 56;
      for (const prism of this.prisms) {
        const dx = prism.x - px;
        const dy = prism.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDistSq) {
          bestDistSq = d2;
          nearest = prism;
        }
      }
      if (nearest) {
        this.nearbyPrismId = nearest.id;
        if (input && typeof input.consumeInteractPress === 'function' && input.consumeInteractPress()) {
          this.rotatePrism(nearest);
        }
      }
    }

    for (const sw of this.circuitSwitches) {
      if (sw.errorCooldown > 0) {
        sw.errorCooldown = Math.max(0, sw.errorCooldown - deltaTime);
      }
      if (!sw.activated && overlapsCircleAABB(sw, player)) {
        const res = activateCircuitSwitch(
          this.circuitSwitches,
          sw,
          this.powerNodes,
          this.conductors
        );
        if (res.status === 'activated') {
          this.spawnBurstFeedback(sw.x, sw.y, PALETTE.accentEmerald, `CIRCUIT #${sw.sequenceOrder} ON!`);
          this.callbacks.onCircuitSwitch?.(sw);
          if (this.areNodesComplete) {
            this.callbacks.onAllNodesPowered?.();
          }
        } else if (res.status === 'out_of_order' && sw.errorCooldown <= 0) {
          sw.errorCooldown = 0.85;
          this.spawnBurstFeedback(sw.x, sw.y, '#f87171', `ACTIVATE #${res.expectedOrder} FIRST!`);
          this.callbacks.onCircuitError?.(sw, res.expectedOrder);
        }
      }
    }

    for (const cp of this.checkpoints) {
      if (!cp.activated && overlapsCircleAABB({ x: cp.x, y: cp.y - 16, radius: cp.radius }, player)) {
        cp.activated = true;
        this.activeSpawn = {
          x: cp.x - player.width / 2,
          bottomY: cp.y,
        };
        this.spawnBurstFeedback(cp.x, cp.y - 24, PALETTE.accentEmerald, 'CHECKPOINT SAVED!');
        this.callbacks.onCheckpoint?.(cp);
      }
    }

    if (!this.targetsLocked && this.targets.length > 0) {
      for (const target of this.targets) {
        if (overlapsCircleAABB(target, player)) {
          const wasInactive = target.activeTimer <= 0;
          target.activeTimer = target.linkDuration;
          if (wasInactive) {
            this.spawnBurstFeedback(target.x, target.y, '#fbbf24', `${target.label || 'TARGET'} ACTIVE!`);
            this.callbacks.onTargetActivate?.(target);
          }
        }
      }

      if (this.targets.every((t) => t.activeTimer > 0)) {
        this.targetsLocked = true;
        for (const t of this.targets) {
          t.locked = true;
        }
        this.spawnBurstFeedback(
          this.targets[0].x,
          this.targets[0].y - 16,
          PALETTE.accentEmerald,
          'TARGETS LINKED!'
        );
        this.callbacks.onTargetsLocked?.();
      }
    }

    for (const item of this.collectibles) {
      if (!item.collected && overlapsCircleAABB(item, player)) {
        item.collected = true;
        this.collectedCount += 1;
        this.spawnBurstFeedback(item.x, item.y, '#a5b4fc', '+100 CORE');
        this.callbacks.onCollect?.(item);
      }
    }

    if (
      this.portal &&
      !this.portalReached &&
      this.isPortalUnlocked &&
      overlapsCircleAABB(this.portal, player)
    ) {
      this.portalReached = true;
      this.spawnBurstFeedback(this.portal.x, this.portal.y, PALETTE.accentEmerald, 'CHAMBER CLEAR!');
      this.callbacks.onPortalComplete?.();
    }
  }

  mountToScene(scene) {
    scene.add(RENDER_LAYERS.PLATFORMS, {
      render: (ctx, info) => this.renderPlatforms(ctx, info?.elapsedTime ?? 0),
    });
    scene.add(RENDER_LAYERS.OBSTACLES, {
      render: (ctx, info) => this.renderObstacles(ctx, info?.elapsedTime ?? 0),
    });
    scene.add(RENDER_LAYERS.OBJECTS, {
      render: (ctx, info) => this.renderObjects(ctx, info?.elapsedTime ?? 0),
    });
  }

  renderPlatforms(ctx, elapsedTime = 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.25;
    for (const p of this.platforms) {
      if (p.moveAxis === 'x') {
        const cy = p.baseY + p.height / 2;
        ctx.beginPath();
        ctx.moveTo(p.baseX - p.moveRange + p.width / 2, cy);
        ctx.lineTo(p.baseX + p.moveRange + p.width / 2, cy);
        ctx.stroke();
      } else if (p.moveAxis === 'y') {
        const cx = p.baseX + p.width / 2;
        ctx.beginPath();
        ctx.moveTo(cx, p.baseY - p.moveRange + p.height / 2);
        ctx.lineTo(cx, p.baseY + p.moveRange + p.height / 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    for (const platform of this.platforms) {
      drawPlatform(ctx, { accentColor: this.accentColor, phase: elapsedTime, ...platform });
    }
  }

  renderObstacles(ctx, elapsedTime = 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.22)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.25;
    for (const obs of this.obstacles) {
      if (obs.moveAxis === 'x') {
        const cy = obs.baseY + obs.height / 2;
        ctx.beginPath();
        ctx.moveTo(obs.baseX - obs.moveRange + obs.width / 2, cy);
        ctx.lineTo(obs.baseX + obs.moveRange + obs.width / 2, cy);
        ctx.stroke();
      } else if (obs.moveAxis === 'y') {
        const cx = obs.baseX + obs.width / 2;
        ctx.beginPath();
        ctx.moveTo(cx, obs.baseY - obs.moveRange + obs.height / 2);
        ctx.lineTo(cx, obs.baseY + obs.moveRange + obs.height / 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    for (const obstacle of this.obstacles) {
      drawObstacle(ctx, {
        phase: elapsedTime,
        playerForm: this.playerForm,
        ...obstacle,
      });
    }
  }

  renderOpticalBeams(ctx) {
    if (this.beamSegments.length === 0 && this.emitters.length === 0) {
      return;
    }

    ctx.save();
    for (const seg of this.beamSegments) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.30)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = '#e0e7ff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    for (const emitter of this.emitters) {
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.arc(emitter.x, emitter.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = emitter.color ?? '#a78bfa';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  renderObjects(ctx, elapsedTime = 0) {
    renderConductors(ctx, this.conductors, elapsedTime);
    this.renderOpticalBeams(ctx);

    ctx.save();
    const padX = this.spawn.x + 17;
    const padY = this.spawn.y + 48;
    ctx.strokeStyle = this.accentColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX - 16, padY - 2);
    ctx.lineTo(padX + 16, padY - 2);
    ctx.stroke();
    ctx.fillStyle = this.accentColor;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START', padX, padY - 8);
    ctx.restore();

    for (const hint of this.hints) {
      drawHintBadge(ctx, { accentColor: this.accentColor, ...hint });
    }

    for (const sw of this.circuitSwitches) {
      if (sw.errorCooldown > 0) {
        sw.errorCooldown = Math.max(0, sw.errorCooldown - deltaTime);
      }
      if (!sw.activated && overlapsCircleAABB(sw, player)) {
        const res = activateCircuitSwitch(
          this.circuitSwitches,
          sw,
          this.powerNodes,
          this.conductors
        );
        if (res.status === 'activated') {
          this.spawnBurstFeedback(sw.x, sw.y, PALETTE.accentEmerald, `CIRCUIT #${sw.sequenceOrder} ON!`);
          this.callbacks.onCircuitSwitch?.(sw);
          if (this.areNodesComplete) {
            this.callbacks.onAllNodesPowered?.();
          }
        } else if (res.status === 'out_of_order' && sw.errorCooldown <= 0) {
          sw.errorCooldown = 0.85;
          this.spawnBurstFeedback(sw.x, sw.y, '#f87171', `ACTIVATE #${res.expectedOrder} FIRST!`);
          this.callbacks.onCircuitError?.(sw, res.expectedOrder);
        }
      }
    }

    for (const cp of this.checkpoints) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        unlocked: cp.activated,
        ...cp,
      });
    }

    for (const target of this.targets) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        unlocked: target.locked,
        reached: target.activeTimer > 0,
        progress: target.linkDuration > 0 ? target.activeTimer / target.linkDuration : 0,
        ...target,
      });
    }

    for (const prism of this.prisms) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        reached: prism.id === this.nearbyPrismId,
        label: OPTICAL_DIRECTIONS[prism.dirIndex % OPTICAL_DIRECTIONS.length].label,
        ...prism,
      });
    }

    for (const receiver of this.receivers) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        unlocked: receiver.activated,
        ...receiver,
      });
    }

    const expectedSeq = getNextExpectedOrder(this.circuitSwitches);
    for (const sw of this.circuitSwitches) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        unlocked: sw.activated,
        reached: sw.sequenceOrder === expectedSeq,
        ...sw,
      });
    }

    for (const node of this.powerNodes) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        unlocked: node.powered,
        ...node,
      });
    }

    for (const obj of this.objects) {
      drawGameObject(ctx, { accentColor: this.accentColor, phase: elapsedTime, ...obj });
    }

    for (const item of this.collectibles) {
      drawGameObject(ctx, {
        accentColor: '#818cf8',
        phase: elapsedTime,
        ...item,
      });
    }

    if (this.portal) {
      drawGameObject(ctx, {
        accentColor: this.accentColor,
        phase: elapsedTime,
        unlocked: this.isPortalUnlocked,
        reached: this.portalReached,
        ...this.portal,
      });
    }

    this.renderEffects(ctx);
  }

  renderEffects(ctx) {
    ctx.save();
    for (const fx of this.effects) {
      const progress = fx.life / fx.duration;
      const alpha = Math.max(0, 1 - progress);
      ctx.globalAlpha = alpha;

      if (fx.kind === 'ring') {
        const r = fx.radius + (fx.maxRadius - fx.radius) * progress;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'particle') {
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'text') {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = fx.color;
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(fx.label, fx.x, fx.y);
      }
    }
    ctx.restore();
  }

  render(ctx, elapsedTime = 0) {
    this.renderPlatforms(ctx, elapsedTime);
    this.renderObstacles(ctx, elapsedTime);
    this.renderObjects(ctx, elapsedTime);
  }

  reset() {
    this.init();
  }

  destroy() {
    this.initialized = false;
  }
}
