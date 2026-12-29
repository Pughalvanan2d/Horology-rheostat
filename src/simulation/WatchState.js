import { LEVELS } from '../levels/levelDefinitions.js';

/**
 * Runtime state for Horology Rheostat.
 * Holds active level topology, dynamic mechanical entities, particles, and game status.
 */
export class WatchState {
  constructor() {
    this.phase = 'MENU'; // MENU | PLAYING | PAUSED | VICTORY | DEFEAT
    this.levelIndex = 0;
    this.level = LEVELS[0];
    this.selectedNodeIndex = 0;

    this.elapsedTime = 0;
    this.transfers = 0;
    this.collisions = 0;
    this.slipCount = 0;
    this.stability = 100;
    this.score = 0;
    this.endReason = '';
    this.warningText = '';

    this.nodes = [];
    this.gears = [];
    this.gearMap = new Map();
    this.gearLinks = [];
    this.momentumPulses = [];
    this.escapement = {
      x: 0,
      y: 0,
      gearId: '',
      nodeId: '',
      state: 'ENGAGED', // ENGAGED | IMPULSE | RELEASED
      palletAngle: 0,
      cycleTimer: 0,
    };
    this.coils = [];
    this.conveyors = [];
    this.items = [];
    this.obstacles = [];
    this.sparks = [];
    this.spawnTimer = 1.0;

    this.loadLevel(0);
  }

  loadLevel(index) {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.level = LEVELS[clamped];
    this.selectedNodeIndex = 0;

    this.elapsedTime = 0;
    this.transfers = 0;
    this.collisions = 0;
    this.slipCount = 0;
    this.stability = 100;
    this.score = 0;
    this.endReason = '';
    this.warningText = '';

    this.nodes = this.level.rheostatNodes.map((n) => ({
      ...n,
      resistance: n.initialResistance,
      targetResistance: n.initialResistance,
      hovered: false,
      dragging: false,
      glow: 0,
    }));

    this.gears = this.level.gears.map((g) => ({
      ...g,
      angle: 0,
      currentSpeed: g.baseSpeed * g.direction,
      momentumDelta: 0,
      stress: 0,
    }));
    this.gearMap = new Map(this.gears.map((g) => [g.id, g]));

    this.gearLinks = this.level.gearLinks.map((l) => ({ ...l }));
    this.momentumPulses = [];

    this.escapement = {
      ...this.level.escapement,
      state: 'ENGAGED',
      palletAngle: -0.18,
      cycleTimer: 0,
    };

    this.coils = this.level.coils.map((c) => ({
      ...c,
      tension: 0.15,
      angle: 0,
      state: 'STABLE', // STABLE | STRAINED | SLIPPING
      slipTimer: 0,
    }));

    this.conveyors = this.level.conveyors.map((c) => {
      const segments = [];
      let totalLength = 0;
      for (let i = 0; i < c.points.length - 1; i++) {
        const p0 = c.points[i];
        const p1 = c.points[i + 1];
        const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        segments.push({ p0, p1, len, startDist: totalLength });
        totalLength += len;
      }
      return {
        ...c,
        segments,
        totalLength,
        currentSpeed: c.baseSpeed,
        beltOffset: 0,
      };
    });

    this.items = [];
    this.obstacles = this.level.obstacles.map((o) => ({
      ...o,
      active: true,
      flash: 0,
    }));
    this.sparks = [];
    this.spawnTimer = 0.8;
  }

  getNodeById(id) {
    return this.nodes.find((n) => n.id === id) || null;
  }
}
