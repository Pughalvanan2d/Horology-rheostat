/**
 * Level definitions for Horology Rheostat.
 * Level 1: Introductory 2-node pocketwatch calibre with static gates and no slipping coils.
 * Level 2: Multi-node chronometer calibre with cross-coupled rings, slipping mainspring coils,
 *          and dynamic moving mechanical hazards.
 */
export const LEVELS = [
  {
    id: 1,
    name: "Level 1: Apprentice's Calibre",
    shortDesc:
      'Regulate two rheostat nodes to guide brass pinions past static escapement gates. Stable mainspring.',
    targetTransfers: 6,
    maxCollisions: 3,
    maxSlips: 3,
    hasActiveCoils: false,
    spawnInterval: 3.4,

    // Circular puzzle rings / chambers
    puzzleRings: [
      { x: -70, y: -20, radius: 92, label: 'Primary Chamber' },
      { x: 75, y: 15, radius: 88, label: 'Transfer Ring' },
    ],

    // Interactive Rheostat Nodes (placed cleanly around perimeter)
    rheostatNodes: [
      {
        id: 'nodeA',
        label: 'Node A (West)',
        x: -162,
        y: -78,
        initialResistance: 0.45,
        connectedGears: ['barrel', 'center'],
        connectedConveyors: ['convA'],
      },
      {
        id: 'nodeB',
        label: 'Node B (East)',
        x: 162,
        y: -78,
        initialResistance: 0.5,
        connectedGears: ['third', 'escape'],
        connectedConveyors: ['convB'],
      },
    ],

    // Gear network
    gears: [
      { id: 'barrel', x: -102, y: -46, radius: 42, teeth: 24, spokes: 0, baseSpeed: 1.4, direction: 1, nodeId: 'nodeA', color: '#b89352' },
      { id: 'center', x: -30, y: -18, radius: 34, teeth: 20, spokes: 5, baseSpeed: 1.75, direction: -1, nodeId: 'nodeA', color: '#d4af37' },
      { id: 'third', x: 36, y: -18, radius: 32, teeth: 18, spokes: 5, baseSpeed: 1.85, direction: 1, nodeId: 'nodeB', color: '#c9a449' },
      { id: 'escape', x: 102, y: 20, radius: 36, teeth: 15, spokes: 4, baseSpeed: 2.1, direction: -1, nodeId: 'nodeB', color: '#edd06b', isEscapement: true },
    ],

    // Coupled gear links for momentum transfer
    gearLinks: [
      { from: 'barrel', to: 'center', ratio: 1.2 },
      { from: 'center', to: 'third', ratio: 1.05 },
      { from: 'third', to: 'escape', ratio: 1.15 },
    ],

    // Escapement-pallet position
    escapement: {
      x: 102,
      y: -32,
      gearId: 'escape',
      nodeId: 'nodeB',
    },

    // Mainspring coils (passive in Level 1)
    coils: [
      { id: 'coil1', x: -102, y: -46, radius: 24, nodeId: 'nodeA', activeSlipping: false },
    ],

    // Conveyor pathways
    conveyors: [
      {
        id: 'convA',
        nodeId: 'nodeA',
        baseSpeed: 58,
        points: [
          { x: -165, y: 55 },
          { x: -45, y: 55 },
          { x: 0, y: 88 },
        ],
      },
      {
        id: 'convB',
        nodeId: 'nodeB',
        baseSpeed: 62,
        points: [
          { x: 0, y: 88 },
          { x: 65, y: 120 },
          { x: 165, y: 86 },
        ],
      },
    ],

    // Static obstacles along conveyor corridors (periodic shutters / static blocks)
    obstacles: [
      {
        id: 'gate1',
        type: 'shutter',
        x: -95,
        y: 55,
        radius: 15,
        period: 3.8,
        phase: 0,
        activeDuty: 0.44, // closed 44% of cycle
      },
      {
        id: 'gate2',
        type: 'shutter',
        x: 92,
        y: 108,
        radius: 15,
        period: 3.2,
        phase: 1.4,
        activeDuty: 0.46,
      },
    ],
  },

  {
    id: 2,
    name: "Level 2: Chronometer's Crucible",
    shortDesc:
      'Coordinate three cross-coupled rheostat nodes, tame slipping mainspring coils, and dodge moving hazards.',
    targetTransfers: 8,
    maxCollisions: 3,
    maxSlips: 3,
    hasActiveCoils: true,
    spawnInterval: 2.9,

    puzzleRings: [
      { x: -82, y: -25, radius: 84, label: 'Barrel Ring' },
      { x: 0, y: 20, radius: 90, label: 'Center Ring' },
      { x: 85, y: -20, radius: 82, label: 'Escape Ring' },
    ],

    rheostatNodes: [
      {
        id: 'nodeA',
        label: 'Node A (Barrel)',
        x: -172,
        y: -76,
        initialResistance: 0.42,
        connectedGears: ['barrel', 'idler'],
        connectedConveyors: ['convA'],
      },
      {
        id: 'nodeB',
        label: 'Node B (Center)',
        x: 0,
        y: -158,
        initialResistance: 0.5,
        connectedGears: ['center', 'fourth'],
        connectedConveyors: ['convB'],
      },
      {
        id: 'nodeC',
        label: 'Node C (Escape)',
        x: 172,
        y: -76,
        initialResistance: 0.46,
        connectedGears: ['third', 'escape'],
        connectedConveyors: ['convC'],
      },
    ],

    gears: [
      { id: 'barrel', x: -112, y: -38, radius: 38, teeth: 22, spokes: 0, baseSpeed: 1.6, direction: 1, nodeId: 'nodeA', color: '#b89352' },
      { id: 'idler', x: -50, y: -10, radius: 28, teeth: 16, spokes: 4, baseSpeed: 1.9, direction: -1, nodeId: 'nodeA', color: '#c9a449' },
      { id: 'center', x: 0, y: 18, radius: 34, teeth: 20, spokes: 5, baseSpeed: 1.8, direction: 1, nodeId: 'nodeB', color: '#d4af37' },
      { id: 'fourth', x: 48, y: -16, radius: 26, teeth: 16, spokes: 4, baseSpeed: 2.1, direction: -1, nodeId: 'nodeB', color: '#b89352' },
      { id: 'third', x: 96, y: -42, radius: 28, teeth: 18, spokes: 5, baseSpeed: 2.2, direction: 1, nodeId: 'nodeC', color: '#c9a449' },
      { id: 'escape', x: 118, y: 20, radius: 34, teeth: 15, spokes: 4, baseSpeed: 2.4, direction: -1, nodeId: 'nodeC', color: '#edd06b', isEscapement: true },
    ],

    gearLinks: [
      { from: 'barrel', to: 'idler', ratio: 1.2 },
      { from: 'idler', to: 'center', ratio: 1.1 },
      { from: 'center', to: 'fourth', ratio: 1.15 },
      { from: 'fourth', to: 'third', ratio: 1.1 },
      { from: 'third', to: 'escape', ratio: 1.2 },
    ],

    escapement: {
      x: 118,
      y: -28,
      gearId: 'escape',
      nodeId: 'nodeC',
    },

    // Active slipping mainspring coils
    coils: [
      { id: 'coil1', x: -112, y: -38, radius: 22, nodeId: 'nodeA', activeSlipping: true },
      { id: 'coil2', x: 0, y: 18, radius: 19, nodeId: 'nodeB', activeSlipping: true },
    ],

    conveyors: [
      {
        id: 'convA',
        nodeId: 'nodeA',
        baseSpeed: 64,
        points: [
          { x: -175, y: 68 },
          { x: -72, y: 98 },
        ],
      },
      {
        id: 'convB',
        nodeId: 'nodeB',
        baseSpeed: 68,
        points: [
          { x: -72, y: 98 },
          { x: 0, y: 122 },
          { x: 74, y: 102 },
        ],
      },
      {
        id: 'convC',
        nodeId: 'convC',
        baseSpeed: 66,
        points: [
          { x: 74, y: 102 },
          { x: 175, y: 74 },
        ],
      },
    ],

    // Dynamic moving hazards + timed shutters
    obstacles: [
      {
        id: 'pendulum1',
        type: 'mover',
        baseX: -120,
        baseY: 84,
        x: -120,
        y: 84,
        radius: 14,
        ampX: 0,
        ampY: 34,
        freq: 1.65,
        phase: 0,
      },
      {
        id: 'gateCenter',
        type: 'shutter',
        x: 0,
        y: 122,
        radius: 16,
        period: 2.9,
        phase: 0.7,
        activeDuty: 0.48,
      },
      {
        id: 'pendulum2',
        type: 'mover',
        baseX: 122,
        baseY: 88,
        x: 122,
        y: 88,
        radius: 14,
        ampX: 0,
        ampY: 36,
        freq: 2.0,
        phase: 1.8,
      },
    ],
  },
];
