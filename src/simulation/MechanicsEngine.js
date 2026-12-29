/**
 * Physics & mechanical simulation engine for Horology Rheostat.
 * Updates rheostat damping, escapement-pallet cycles, gear momentum transfer,
 * mainspring coil tension/slipping, conveyor transport, and collision detection.
 */
export class MechanicsEngine {
  /**
   * @param {import('./WatchState.js').WatchState} state
   * @param {import('../audio/SoundEngine.js').SoundEngine} sound
   */
  constructor(state, sound) {
    this.state = state;
    this.sound = sound;
    this._onEndCallback = null;
  }

  setOnEndCallback(cb) {
    this._onEndCallback = cb;
  }

  update(dt) {
    const { state } = this;
    if (state.phase !== 'PLAYING') return;

    state.elapsedTime += dt;
    state.warningText = '';

    this._updateNodes(dt);
    this._updateEscapement(dt);
    this._updateGearsAndMomentum(dt);
    this._updateCoils(dt);
    this._updateConveyorsAndItems(dt);
    this._updateObstacles(dt);
    this._checkCollisions();
    this._updateSparks(dt);
    this._evaluateStabilityAndEnd(dt);
  }

  _updateNodes(dt) {
    for (const node of this.state.nodes) {
      const diff = node.targetResistance - node.resistance;
      node.resistance += diff * Math.min(1, dt * 12);
      if (Math.abs(diff) > 0.015) {
        node.glow = Math.min(1, node.glow + dt * 6);
      } else {
        node.glow = Math.max(0, node.glow - dt * 3);
      }
    }
  }

  _updateEscapement(dt) {
    const esc = this.state.escapement;
    const node = this.state.getNodeById(esc.nodeId);
    const resistance = node ? node.resistance : 0.5;
    // Higher resistance slows the escapement beat frequency
    const beatPeriod = 0.22 + resistance * 0.48;

    esc.cycleTimer += dt;
    if (esc.cycleTimer >= beatPeriod) {
      esc.cycleTimer -= beatPeriod;
      if (esc.state === 'ENGAGED') {
        esc.state = 'IMPULSE';
        esc.palletAngle = 0.2;
        this.sound.playTick(0.45 + (1 - resistance) * 0.4);
      } else {
        esc.state = 'ENGAGED';
        esc.palletAngle = -0.2;
        this.sound.playTick(0.35 + (1 - resistance) * 0.35);
      }
    } else if (esc.cycleTimer > beatPeriod * 0.35 && esc.state === 'IMPULSE') {
      esc.state = 'RELEASED';
    }
  }

  _updateGearsAndMomentum(dt) {
    const { state } = this;

    // 1. Base target speed from connected rheostat node
    for (const gear of state.gears) {
      const node = state.getNodeById(gear.nodeId);
      const res = node ? node.resistance : 0.5;
      // Resistance 0 -> 1.5x speed; Resistance 1 -> 0.22x speed
      const speedMul = 1.5 - res * 1.28;
      let targetSpeed = gear.baseSpeed * gear.direction * speedMul;

      // Escapement modulates its own gear slightly
      if (gear.isEscapement && state.escapement.state === 'ENGAGED') {
        targetSpeed *= 0.82;
      }

      const prevSpeed = gear.currentSpeed;
      gear.currentSpeed += (targetSpeed - gear.currentSpeed) * Math.min(1, dt * 6);
      gear.momentumDelta = Math.abs(gear.currentSpeed - prevSpeed);
      gear.angle = (gear.angle + gear.currentSpeed * dt) % (Math.PI * 2);
      gear.stress = Math.max(0, gear.stress - dt * 1.5);
    }

    // 2. Momentum transfer across coupled gear links
    for (const link of state.gearLinks) {
      const gA = state.gearMap.get(link.from);
      const gB = state.gearMap.get(link.to);
      if (!gA || !gB) continue;

      const magA = Math.abs(gA.currentSpeed);
      const magB = Math.abs(gB.currentSpeed);
      const diff = magA - magB;

      // Couple neighboring speeds subtly
      const transfer = diff * 0.35 * dt * 5;
      gB.currentSpeed += Math.sign(gB.currentSpeed || gB.direction) * transfer;
      gA.currentSpeed -= Math.sign(gA.currentSpeed || gA.direction) * transfer * 0.5;

      // Visual momentum pulse when speed differential is noticeable
      if (Math.abs(diff) > 0.38 && Math.random() < dt * 4.5) {
        state.momentumPulses.push({
          fromX: gA.x,
          fromY: gA.y,
          toX: gB.x,
          toY: gB.y,
          t: 0,
          speed: 2.2,
          color: diff > 0 ? '#edd06b' : '#5899e2',
        });
      }
    }

    // Update momentum pulses
    for (let i = state.momentumPulses.length - 1; i >= 0; i--) {
      const p = state.momentumPulses[i];
      p.t += p.speed * dt;
      if (p.t >= 1) {
        state.momentumPulses.splice(i, 1);
      }
    }
  }

  _updateCoils(dt) {
    const { state } = this;
    for (const coil of state.coils) {
      const node = state.getNodeById(coil.nodeId);
      const res = node ? node.resistance : 0.5;
      coil.angle = (coil.angle + (1.2 - res * 0.8) * dt) % (Math.PI * 2);

      if (!coil.activeSlipping) {
        // Passive coil in Level 1
        coil.tension = 0.2 + (1 - res) * 0.25;
        coil.state = 'STABLE';
        continue;
      }

      // Active slipping coil in Level 2:
      // Safe sweet spot is roughly 0.30 <= res <= 0.72.
      // Outside that band, tension builds; inside it, tension relaxes.
      if (coil.slipTimer > 0) {
        coil.slipTimer -= dt;
        coil.state = 'SLIPPING';
        coil.tension = Math.max(0.45, coil.tension - dt * 0.45);
        state.warningText = 'MAINSPRING COIL SLIPPING!';
        continue;
      }

      const unbalanced = res < 0.26 || res > 0.76;
      if (unbalanced) {
        const rate = res < 0.26 ? 0.22 : 0.18;
        coil.tension = Math.min(1.0, coil.tension + rate * dt);
      } else {
        coil.tension = Math.max(0.15, coil.tension - 0.16 * dt);
      }

      if (coil.tension >= 1.0) {
        coil.state = 'SLIPPING';
        coil.slipTimer = 1.4;
        state.slipCount += 1;
        state.stability = Math.max(0, state.stability - 18);
        this.sound.playCoilSlip();
        this._emitSparks(coil.x, coil.y, 16, '#f59e0b');

        // Inject sudden momentum spike into connected gears
        for (const gear of state.gears) {
          if (gear.nodeId === coil.nodeId) {
            gear.currentSpeed *= 1.65;
            gear.stress = 1.0;
          }
        }
      } else if (coil.tension >= 0.72) {
        coil.state = 'STRAINED';
        if (!state.warningText) {
          state.warningText = 'COIL TENSION HIGH — REBALANCE NODE';
        }
      } else {
        coil.state = 'STABLE';
      }
    }
  }

  _updateConveyorsAndItems(dt) {
    const { state } = this;

    // Update conveyor speeds from rheostat nodes
    for (const conv of state.conveyors) {
      const node = state.getNodeById(conv.nodeId);
      const res = node ? node.resistance : 0.5;
      const targetSpeed = conv.baseSpeed * (1.5 - res * 1.32);
      conv.currentSpeed += (targetSpeed - conv.currentSpeed) * Math.min(1, dt * 8);
      conv.beltOffset = (conv.beltOffset + conv.currentSpeed * dt) % 24;
    }

    // Spawn new brass pinion items
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.items.length < 4) {
      state.spawnTimer = state.level.spawnInterval;
      state.items.push({
        id: Math.random().toString(36).slice(2, 8),
        convIndex: 0,
        dist: 0,
        x: state.conveyors[0].points[0].x,
        y: state.conveyors[0].points[0].y,
        radius: 9,
        hitCooldown: 0,
      });
    }

    // Advance items along conveyor chain
    for (let i = state.items.length - 1; i >= 0; i--) {
      const item = state.items[i];
      if (item.hitCooldown > 0) item.hitCooldown -= dt;

      const conv = state.conveyors[item.convIndex];
      item.dist += Math.max(4, conv.currentSpeed) * dt;

      if (item.dist >= conv.totalLength) {
        if (item.convIndex < state.conveyors.length - 1) {
          item.convIndex += 1;
          item.dist = 0;
        } else {
          // Safely delivered!
          state.items.splice(i, 1);
          state.transfers += 1;
          state.stability = Math.min(100, state.stability + 4);
          this.sound.playTransfer();
          this._emitSparks(conv.points[conv.points.length - 1].x, conv.points[conv.points.length - 1].y, 10, '#34d399');
          continue;
        }
      }

      const activeConv = state.conveyors[item.convIndex];
      const pos = this._samplePolyline(activeConv, item.dist);
      item.x = pos.x;
      item.y = pos.y;
    }
  }

  _samplePolyline(conv, dist) {
    for (const seg of conv.segments) {
      if (dist <= seg.startDist + seg.len) {
        const localT = seg.len > 0 ? (dist - seg.startDist) / seg.len : 0;
        return {
          x: seg.p0.x + (seg.p1.x - seg.p0.x) * localT,
          y: seg.p0.y + (seg.p1.y - seg.p0.y) * localT,
        };
      }
    }
    const last = conv.points[conv.points.length - 1];
    return { x: last.x, y: last.y };
  }

  _updateObstacles(dt) {
    const t = this.state.elapsedTime;
    for (const obs of this.state.obstacles) {
      if (obs.flash > 0) obs.flash = Math.max(0, obs.flash - dt * 3);

      if (obs.type === 'shutter') {
        const cycle = ((t + obs.phase) % obs.period) / obs.period;
        obs.active = cycle < obs.activeDuty;
      } else if (obs.type === 'mover') {
        obs.active = true;
        obs.x = obs.baseX + Math.sin(t * obs.freq + obs.phase) * obs.ampX;
        obs.y = obs.baseY + Math.cos(t * obs.freq + obs.phase) * obs.ampY;
      }
    }
  }

  _checkCollisions() {
    const { state } = this;
    for (let i = state.items.length - 1; i >= 0; i--) {
      const item = state.items[i];
      if (item.hitCooldown > 0) continue;

      for (const obs of state.obstacles) {
        if (!obs.active) continue;
        const d = Math.hypot(item.x - obs.x, item.y - obs.y);
        if (d < item.radius + obs.radius - 2) {
          item.hitCooldown = 0.85;
          obs.flash = 1.0;
          state.collisions += 1;
          state.stability = Math.max(0, state.stability - 20);
          state.warningText = 'COLLISION DETECTED — ADJUST RHEOSTAT!';
          this.sound.playCollision();
          this._emitSparks(item.x, item.y, 18, '#ef4444');
          // Remove collided pinion so it doesn't get stuck
          state.items.splice(i, 1);
          break;
        }
      }
    }
  }

  _emitSparks(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 95;
      this.state.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
      });
    }
  }

  _updateSparks(dt) {
    for (let i = this.state.sparks.length - 1; i >= 0; i--) {
      const s = this.state.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= dt;
      if (s.life <= 0) {
        this.state.sparks.splice(i, 1);
      }
    }
  }

  _evaluateStabilityAndEnd(dt) {
    const { state } = this;
    // Gentle passive stability recovery when operating cleanly
    if (!state.warningText) {
      state.stability = Math.min(100, state.stability + dt * 1.4);
    }

    if (state.transfers >= state.level.targetTransfers) {
      state.phase = 'VICTORY';
      state.endReason = `All ${state.level.targetTransfers} brass pinions stabilized and transferred safely.`;
      state.score = Math.max(
        100,
        Math.round(1200 + state.stability * 10 - state.collisions * 150 - state.slipCount * 120 - state.elapsedTime * 5)
      );
      this.sound.playVictory();
      if (this._onEndCallback) this._onEndCallback(state);
      return;
    }

    if (state.collisions >= state.level.maxCollisions) {
      this._triggerDefeat('Excessive mechanical collisions damaged the gear train.');
    } else if (state.level.hasActiveCoils && state.slipCount >= state.level.maxSlips) {
      this._triggerDefeat('Repeated mainspring coil slipping destabilized the chronometer.');
    } else if (state.stability <= 0) {
      this._triggerDefeat('Mechanical stability dropped to critical zero.');
    }
  }

  _triggerDefeat(reason) {
    const { state } = this;
    state.phase = 'DEFEAT';
    state.endReason = reason;
    state.score = Math.max(0, Math.round(state.transfers * 120));
    if (this._onEndCallback) this._onEndCallback(state);
  }
}
