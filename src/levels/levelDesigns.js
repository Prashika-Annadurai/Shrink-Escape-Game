/**
 * Declarative environment, puzzle layout, obstacle, collectible, and portal
 * configurations for all 5 playable levels within the 1000x600 canvas.
 */
export const LEVEL_CONFIGS = Object.freeze([
  {
    id: 1,
    name: 'Macro Threshold',
    subtitle: 'Chamber 01 — Initial Calibration',
    accentColor: '#38bdf8',
    scaleRange: { min: 0.4, max: 1.0 },
    allowFallOut: true,
    theme: {
      id: 'threshold',
      bgTop: '#08101e',
      bgMid: '#0d192c',
      bgBottom: '#060a12',
      glowPrimary: 'rgba(56, 189, 248, 0.13)',
      glowSecondary: 'rgba(129, 140, 248, 0.10)',
      accentColor: '#38bdf8',
    },
    spawn: { x: 48, y: 508 },
    platforms: [
      // Left floor (Step 1) and Right floor (Step 2) separated by a recoverable pit
      { x: 0, y: 556, width: 320, height: 44 },
      { x: 375, y: 488, width: 150, height: 22 },
      { x: 560, y: 556, width: 440, height: 44 },
      { x: 845, y: 478, width: 70, height: 20 },
    ],
    obstacles: [
      // Step 1: Jumpable hurdle wall for Large form
      { x: 150, y: 512, width: 22, height: 44, type: 'wall' },
      // Step 2: Narrow 38px-clearance tunnel (Tiny 26px passes; Large 48px blocked)
      { x: 640, y: 494, width: 145, height: 24, type: 'narrowTunnel' },
      // Step 2: Height-restricted gate (blocks Large; opens for Tiny)
      { x: 805, y: 486, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
    ],
    checkpoints: [{ id: 'cp1-1', x: 590, y: 556 }],
    hints: [
      {
        id: 'step1',
        x: 185,
        y: 386,
        title: 'STEP 1: LARGE FORM',
        subtitle: 'Move [A/D] & Jump [Space] over obstacles',
      },
      {
        id: 'step2',
        x: 735,
        y: 386,
        title: 'STEP 2: TINY FORM',
        subtitle: 'Press [E] to shrink & pass narrow tunnels',
      },
    ],
    collectibles: [
      { id: 'c1-1', x: 450, y: 454 },
      { id: 'c1-2', x: 712, y: 536 },
      { id: 'c1-3', x: 880, y: 446 },
    ],
    portal: { x: 942, y: 518, radius: 22 },
  },
  {
    id: 2,
    name: 'Ventilation Conduit',
    subtitle: 'Chamber 02 — Narrow Passages',
    accentColor: '#60a5fa',
    scaleRange: { min: 0.3, max: 1.0 },
    allowFallOut: true,
    theme: {
      id: 'conduit',
      bgTop: '#070d1a',
      bgMid: '#0f1d33',
      bgBottom: '#050811',
      glowPrimary: 'rgba(96, 165, 250, 0.14)',
      glowSecondary: 'rgba(56, 189, 248, 0.10)',
      accentColor: '#60a5fa',
    },
    spawn: { x: 46, y: 508 },
    platforms: [
      { x: 0, y: 556, width: 390, height: 44 },
      { x: 460, y: 556, width: 540, height: 44 },
      // Horizontal moving shuttle
      { x: 150, y: 472, width: 110, height: 20, moveAxis: 'x', moveRange: 70, moveSpeed: 1.3 },
      // Upper-left duct platforms
      { x: 270, y: 386, width: 140, height: 22 },
      { x: 70, y: 304, width: 165, height: 22 },
      // Vertical moving elevator
      { x: 520, y: 416, width: 100, height: 20, moveAxis: 'y', moveRange: 58, moveSpeed: 1.5 },
      // Mid-right conduit platform
      { x: 660, y: 368, width: 185, height: 22 },
    ],
    obstacles: [
      // Timed vent laser on lower-left route
      {
        x: 310,
        y: 492,
        width: 14,
        height: 64,
        type: 'timedLaser',
        cycleDuration: 3.2,
        activeStart: 1.6,
        activeEnd: 2.8,
        warningDuration: 0.6,
      },
      // Upper narrow tunnel (Tiny passes)
      { x: 110, y: 244, width: 95, height: 22, type: 'narrowTunnel' },
      // Mid-right height gate (Tiny passes to Target B)
      { x: 690, y: 298, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
      // Moving ventilation blade on lower-right floor
      {
        x: 685,
        y: 528,
        width: 30,
        height: 28,
        type: 'ventBlade',
        moveAxis: 'x',
        moveRange: 68,
        moveSpeed: 1.8,
      },
      // Low ceiling guarding Core 3
      { x: 790, y: 494, width: 95, height: 24, type: 'lowCeiling' },
    ],
    checkpoints: [{ id: 'cp2-1', x: 485, y: 556 }],
    targets: [
      { id: 't2-1', x: 90, y: 286, label: 'SW-A', linkDuration: 14 },
      { id: 't2-2', x: 785, y: 350, label: 'SW-B', linkDuration: 14 },
    ],
    hints: [
      {
        id: 'vent-hazard',
        x: 240,
        y: 120,
        title: 'TIMED VENT HAZARDS',
        subtitle: 'Watch amber warnings & ride moving platforms',
      },
      {
        id: 'dual-targets',
        x: 720,
        y: 120,
        title: 'DUAL TARGETS REQUIRED',
        subtitle: 'Activate SW-A & SW-B within 14s to unlock exit',
      },
    ],
    collectibles: [
      { id: 'c2-1', x: 205, y: 436 },
      { id: 'c2-2', x: 158, y: 284 },
      { id: 'c2-3', x: 838, y: 536 },
    ],
    portal: { x: 936, y: 518, radius: 22 },
  },
  {
    id: 3,
    name: 'Optical Prism Lab',
    subtitle: 'Chamber 03 — Precision Shifting',
    accentColor: '#818cf8',
    scaleRange: { min: 0.25, max: 1.0 },
    allowFallOut: true,
    theme: {
      id: 'prism',
      bgTop: '#0b091c',
      bgMid: '#161236',
      bgBottom: '#070512',
      glowPrimary: 'rgba(129, 140, 248, 0.15)',
      glowSecondary: 'rgba(167, 139, 250, 0.11)',
      accentColor: '#818cf8',
    },
    spawn: { x: 46, y: 172 },
    platforms: [
      // Top-left emitter deck & Prism 1 deck
      { x: 20, y: 220, width: 175, height: 22 },
      { x: 245, y: 220, width: 130, height: 22 },
      // Mid-left Prism 2 platform
      { x: 270, y: 422, width: 150, height: 22 },
      // Mid-chamber laser-guarded ledge (Core 2)
      { x: 425, y: 306, width: 110, height: 20 },
      // Lower floor separated by pit
      { x: 0, y: 556, width: 355, height: 44 },
      { x: 425, y: 556, width: 575, height: 44 },
      // Vertical moving elevator to Prism 3
      { x: 650, y: 472, width: 95, height: 20, moveAxis: 'y', moveRange: 44, moveSpeed: 1.5 },
      // Mid-right Prism 3 platform & upper-right Core 3 ledge
      { x: 700, y: 422, width: 145, height: 22 },
      { x: 825, y: 298, width: 150, height: 22 },
    ],
    obstacles: [
      // Timed barrier between spawn deck and Prism 1
      {
        x: 215,
        y: 150,
        width: 16,
        height: 70,
        type: 'timedBarrier',
        cycleDuration: 3.4,
        activeStart: 0.0,
        activeEnd: 1.5,
        warningDuration: 0.5,
      },
      // Moving laser hazard across mid-chamber
      {
        x: 445,
        y: 350,
        width: 70,
        height: 10,
        type: 'timedLaser',
        moveAxis: 'y',
        moveRange: 38,
        moveSpeed: 1.7,
        cycleDuration: 100,
        activeStart: 0,
        activeEnd: 100,
      },
      // Lower narrow tunnel (Tiny passes for Core 1)
      { x: 455, y: 496, width: 140, height: 24, type: 'narrowTunnel' },
      // Height gate before Checkpoint 1
      { x: 615, y: 486, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
      // Low ceiling guarding Core 3 on upper-right ledge
      { x: 835, y: 238, width: 110, height: 22, type: 'lowCeiling' },
    ],
    emitters: [{ id: 'e3-1', x: 36, y: 196, dir: { x: 1, y: 0 }, color: '#a78bfa' }],
    prisms: [
      { id: 'p3-1', x: 395, y: 196, dirIndex: 0 },
      { id: 'p3-2', x: 395, y: 398, dirIndex: 3 },
      { id: 'p3-3', x: 740, y: 398, dirIndex: 1 },
    ],
    receivers: [
      { id: 'r3-1', x: 560, y: 398, label: 'RECV-A' },
      { id: 'r3-2', x: 740, y: 170, label: 'RECV-B' },
    ],
    checkpoints: [{ id: 'cp3-1', x: 660, y: 556 }],
    hints: [
      {
        id: 'optics',
        x: 310,
        y: 112,
        title: 'OPTICAL PRISM PUZZLE',
        subtitle: 'Stand near a prism & press [F] to rotate beam',
      },
      {
        id: 'receivers',
        x: 740,
        y: 112,
        title: 'ACTIVATE BOTH RECEIVERS',
        subtitle: 'Route beam to RECV-A & RECV-B + collect 3 cores',
      },
    ],
    collectibles: [
      { id: 'c3-1', x: 525, y: 538 },
      { id: 'c3-2', x: 480, y: 274 },
      { id: 'c3-3', x: 895, y: 276 },
    ],
    portal: { x: 920, y: 518, radius: 22 },
  },
  {
    id: 4,
    name: 'Micro-Circuit Vault',
    subtitle: 'Chamber 04 — High-Density Grid',
    accentColor: '#34d399',
    scaleRange: { min: 0.18, max: 1.0 },
    allowFallOut: true,
    theme: {
      id: 'circuit',
      bgTop: '#05120e',
      bgMid: '#0a221c',
      bgBottom: '#030a08',
      glowPrimary: 'rgba(52, 211, 153, 0.14)',
      glowSecondary: 'rgba(56, 189, 248, 0.10)',
      accentColor: '#34d399',
    },
    spawn: { x: 904, y: 508 },
    platforms: [
      { x: 0, y: 556, width: 485, height: 44 },
      { x: 560, y: 556, width: 440, height: 44 },
      // Left precision ascent
      { x: 30, y: 472, width: 115, height: 20 },
      { x: 185, y: 390, width: 130, height: 20 },
      // Upper horizontal moving shuttle
      { x: 385, y: 312, width: 105, height: 20, moveAxis: 'x', moveRange: 55, moveSpeed: 1.6 },
      // Upper-center & top-right motherboard decks
      { x: 545, y: 306, width: 165, height: 22 },
      { x: 755, y: 236, width: 220, height: 22 },
    ],
    obstacles: [
      // Lower-right circuit bus tunnel (Tiny passes for Core 1 & Switch 1)
      { x: 685, y: 496, width: 140, height: 24, type: 'narrowTunnel' },
      // Timed electric barrier 1 guarding Switch 1 exit
      {
        x: 650,
        y: 486,
        width: 14,
        height: 70,
        type: 'electricBarrier',
        cycleDuration: 3.0,
        activeStart: 1.5,
        activeEnd: 2.6,
        warningDuration: 0.5,
      },
      // Moving blade hazard patrolling lower-left floor
      {
        x: 310,
        y: 528,
        width: 28,
        height: 28,
        type: 'ventBlade',
        moveAxis: 'x',
        moveRange: 80,
        moveSpeed: 2.1,
      },
      // Height gate before Switch 2
      { x: 205, y: 320, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
      // Timed electric barrier 2 before upper-center deck
      {
        x: 520,
        y: 230,
        width: 14,
        height: 76,
        type: 'electricBarrier',
        cycleDuration: 2.8,
        activeStart: 1.3,
        activeEnd: 2.4,
        warningDuration: 0.5,
      },
      // Low ceiling guarding Core 2
      { x: 570, y: 246, width: 115, height: 22, type: 'lowCeiling' },
    ],
    circuitSwitches: [
      { id: 'sw4-1', x: 605, y: 538, sequenceOrder: 1, label: '1', nodeId: 'n4-1' },
      { id: 'sw4-2', x: 270, y: 372, sequenceOrder: 2, label: '2', nodeId: 'n4-2' },
      { id: 'sw4-3', x: 780, y: 218, sequenceOrder: 3, label: '3', nodeId: 'n4-3' },
    ],
    powerNodes: [
      { id: 'n4-1', x: 540, y: 472, label: 'N-1' },
      { id: 'n4-2', x: 345, y: 346, label: 'N-2' },
      { id: 'n4-3', x: 855, y: 174, label: 'N-3' },
    ],
    conductors: [
      {
        fromId: 'sw4-1',
        toId: 'n4-1',
        points: [
          { x: 605, y: 538 },
          { x: 540, y: 538 },
          { x: 540, y: 472 },
        ],
      },
      {
        fromId: 'sw4-2',
        toId: 'n4-2',
        points: [
          { x: 270, y: 372 },
          { x: 345, y: 372 },
          { x: 345, y: 346 },
        ],
      },
      {
        fromId: 'sw4-3',
        toId: 'n4-3',
        points: [
          { x: 780, y: 218 },
          { x: 780, y: 174 },
          { x: 855, y: 174 },
        ],
      },
    ],
    checkpoints: [{ id: 'cp4-1', x: 140, y: 556 }],
    hints: [
      {
        id: 'circuit-seq',
        x: 745,
        y: 112,
        title: 'CIRCUIT SEQUENCE: 1 → 2 → 3',
        subtitle: 'Activate switches in order to power all 3 nodes',
      },
      {
        id: 'electric-warn',
        x: 260,
        y: 112,
        title: 'TIMED ELECTRIC BARRIERS',
        subtitle: 'Cross during off-cycle & shrink for narrow buses',
      },
    ],
    collectibles: [
      { id: 'c4-1', x: 755, y: 538 },
      { id: 'c4-2', x: 628, y: 288 },
      { id: 'c4-3', x: 830, y: 212 },
    ],
    portal: { x: 935, y: 198, radius: 22 },
  },
  {
    id: 5,
    name: 'Quantum Core Exit',
    subtitle: 'Chamber 05 — Final Escape',
    accentColor: '#f472b6',
    scaleRange: { min: 0.12, max: 1.0 },
    theme: {
      id: 'quantum',
      bgTop: '#140714',
      bgMid: '#240c24',
      bgBottom: '#0b040c',
      glowPrimary: 'rgba(244, 114, 182, 0.15)',
      glowSecondary: 'rgba(129, 140, 248, 0.12)',
      accentColor: '#f472b6',
    },
    spawn: { x: 56, y: 508 },
    platforms: [
      { x: 0, y: 556, width: 1000, height: 44 },
      { x: 540, y: 468, width: 150, height: 22 },
      { x: 360, y: 384, width: 150, height: 22 },
      { x: 540, y: 300, width: 220, height: 22 },
      { x: 800, y: 220, width: 170, height: 22 },
    ],
    obstacles: [
      { x: 210, y: 468, width: 22, height: 88, type: 'wall' },
      { x: 260, y: 486, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
      { x: 330, y: 496, width: 160, height: 24, type: 'narrowTunnel' },
      { x: 580, y: 230, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
      { x: 630, y: 240, width: 110, height: 24, type: 'lowCeiling' },
    ],
    collectibles: [
      { id: 'c5-1', x: 410, y: 538 },
      { id: 'c5-2', x: 435, y: 352 },
      { id: 'c5-3', x: 685, y: 282 },
    ],
    portal: { x: 905, y: 182, radius: 22 },
  },
]);
