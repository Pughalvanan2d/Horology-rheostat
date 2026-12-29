import { CONFIG } from '../core/config.js';

/**
 * Layered Canvas 2D renderer for the Horology Rheostat pocketwatch interior.
 */
export class WatchRenderer {
  /**
   * @param {import('../core/CanvasManager.js').CanvasManager} canvasManager
   */
  constructor(canvasManager) {
    this.canvasManager = canvasManager;
  }

  /**
   * @param {import('../simulation/WatchState.js').WatchState} state
   */
  render(state) {
    const { ctx } = this.canvasManager;
    this.canvasManager.beginFrame();

    this._drawPocketwatchEnvironment(ctx, state);
    this._drawGearLinksAndMomentum(ctx, state);
    this._drawConveyors(ctx, state);
    this._drawGears(ctx, state);
    this._drawCoils(ctx, state);
    this._drawEscapementPallet(ctx, state);
    this._drawObstacles(ctx, state);
    this._drawItems(ctx, state);
    this._drawRheostatNodes(ctx, state);
    this._drawSparks(ctx, state);
  }

  _drawPocketwatchEnvironment(ctx, state) {
    const { palette } = CONFIG;
    const caseR = 238;
    const plateR = 212;

    // Winding crown & bow at 12 o'clock
    ctx.save();
    ctx.strokeStyle = palette.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -caseR - 20, 18, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();

    ctx.fillStyle = palette.brassDark;
    ctx.strokeStyle = palette.brassLight;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-16, -caseR - 18, 32, 22, 5);
    ctx.fill();
    ctx.stroke();

    // Outer brass bezel
    const bezelGrad = ctx.createRadialGradient(-70, -70, plateR * 0.65, 0, 0, caseR);
    bezelGrad.addColorStop(0, palette.brassLight);
    bezelGrad.addColorStop(0.75, palette.brass);
    bezelGrad.addColorStop(1, palette.brassDark);

    ctx.beginPath();
    ctx.arc(0, 0, caseR, 0, Math.PI * 2);
    ctx.fillStyle = bezelGrad;
    ctx.fill();

    // Inner movement plate
    const plateGrad = ctx.createRadialGradient(0, -30, 20, 0, 0, plateR);
    plateGrad.addColorStop(0, '#1b2433');
    plateGrad.addColorStop(1, palette.plateBase);
    ctx.beginPath();
    ctx.arc(0, 0, plateR, 0, Math.PI * 2);
    ctx.fillStyle = plateGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
    ctx.stroke();

    // Minute / tick chapter ring
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      const r1 = plateR - (major ? 14 : 9);
      const r2 = plateR - 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.strokeStyle = major ? 'rgba(237, 208, 107, 0.55)' : 'rgba(212, 175, 55, 0.22)';
      ctx.lineWidth = major ? 2 : 1;
      ctx.stroke();
    }

    // Circular puzzle rings / gear chambers
    for (const ring of state.level.puzzleRings) {
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(12, 17, 26, 0.55)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(159, 176, 196, 0.22)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius - 5, 0, Math.PI * 2);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.16)';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  _drawGearLinksAndMomentum(ctx, state) {
    ctx.save();
    for (const link of state.gearLinks) {
      const gA = state.gearMap.get(link.from);
      const gB = state.gearMap.get(link.to);
      if (!gA || !gB) continue;

      ctx.beginPath();
      ctx.moveTo(gA.x, gA.y);
      ctx.lineTo(gB.x, gB.y);
      ctx.strokeStyle = 'rgba(159, 176, 196, 0.24)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Glowing momentum transfer pulses
    for (const p of state.momentumPulses) {
      const px = p.fromX + (p.toX - p.fromX) * p.t;
      const py = p.fromY + (p.toY - p.fromY) * p.t;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.fill();
    }
    ctx.restore();
  }

  _drawConveyors(ctx, state) {
    const { palette } = CONFIG;
    ctx.save();

    for (let idx = 0; idx < state.conveyors.length; idx++) {
      const conv = state.conveyors[idx];
      const pts = conv.points;

      // Steel outer track
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = '#2d394b';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Inner brass rail
      ctx.strokeStyle = '#151c27';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Animated dashed belt chevrons
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = -conv.beltOffset;
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Entry hopper & Exit receiver
    const firstPt = state.conveyors[0].points[0];
    const lastConv = state.conveyors[state.conveyors.length - 1];
    const lastPt = lastConv.points[lastConv.points.length - 1];

    ctx.beginPath();
    ctx.arc(firstPt.x, firstPt.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(88, 153, 226, 0.22)';
    ctx.fill();
    ctx.strokeStyle = palette.bluedSteel;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lastPt.x, lastPt.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.fill();
    ctx.strokeStyle = palette.emerald;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.restore();
  }

  _drawGears(ctx, state) {
    for (const gear of state.gears) {
      this._drawSingleGear(ctx, gear);
    }
  }

  _drawSingleGear(ctx, gear) {
    const { x, y, radius, teeth, spokes, color, angle, stress } = gear;
    const toothH = Math.max(3.5, radius * 0.14);
    const outerR = radius + toothH * 0.55;
    const rootR = radius - toothH * 0.45;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.46;
      const a3 = a0 + step * 0.7;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      else ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
    }
    ctx.closePath();

    ctx.fillStyle = stress > 0.25 ? CONFIG.palette.amber : color;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.stroke();

    if (spokes > 0) {
      const innerR = rootR * 0.74;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.fillStyle = '#121822';
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2.4, radius * 0.11);
      for (let s = 0; s < spokes; s++) {
        const sa = (s / spokes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sa) * innerR, Math.sin(sa) * innerR);
        ctx.stroke();
      }
    }

    // Steel arbor & ruby jewel
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(5, radius * 0.22), 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.palette.steel;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.5, radius * 0.1), 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.palette.ruby;
    ctx.fill();

    ctx.restore();
  }

  _drawCoils(ctx, state) {
    for (const coil of state.coils) {
      ctx.save();
      ctx.translate(coil.x, coil.y);
      ctx.rotate(coil.angle);

      const turns = 3.5;
      const steps = 65;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const theta = t * turns * Math.PI * 2;
        const r = 4 + t * (coil.radius - 4);
        const px = Math.cos(theta) * r;
        const py = Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      if (coil.state === 'SLIPPING') {
        ctx.strokeStyle = CONFIG.palette.danger;
        ctx.shadowColor = CONFIG.palette.danger;
        ctx.shadowBlur = 12;
      } else if (coil.state === 'STRAINED') {
        ctx.strokeStyle = CONFIG.palette.amber;
        ctx.shadowColor = CONFIG.palette.amber;
        ctx.shadowBlur = 8;
      } else {
        ctx.strokeStyle = CONFIG.palette.bluedSteel;
      }
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawEscapementPallet(ctx, state) {
    const esc = state.escapement;
    ctx.save();
    ctx.translate(esc.x, esc.y);
    ctx.rotate(esc.palletAngle);

    // Steel pallet fork
    ctx.strokeStyle = CONFIG.palette.steelLight;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.moveTo(-14, 16);
    ctx.lineTo(0, 6);
    ctx.lineTo(14, 16);
    ctx.stroke();

    // Ruby pallet stones
    ctx.fillStyle = CONFIG.palette.ruby;
    ctx.beginPath();
    ctx.arc(-14, 16, 3.2, 0, Math.PI * 2);
    ctx.arc(14, 16, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Pivot jewel
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.palette.brassLight;
    ctx.fill();

    ctx.restore();
  }

  _drawObstacles(ctx, state) {
    for (const obs of state.obstacles) {
      ctx.save();
      ctx.translate(obs.x, obs.y);

      if (obs.type === 'shutter') {
        if (obs.active) {
          ctx.beginPath();
          ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
          ctx.fillStyle = obs.flash > 0 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(217, 65, 99, 0.55)';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#ff7b98';
          ctx.stroke();

          // Crossbar
          ctx.beginPath();
          ctx.moveTo(-7, -7);
          ctx.lineTo(7, 7);
          ctx.moveTo(7, -7);
          ctx.lineTo(-7, 7);
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          // Open / safe outline
          ctx.beginPath();
          ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (obs.type === 'mover') {
        ctx.beginPath();
        ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
        ctx.fillStyle = obs.flash > 0 ? '#ef4444' : '#7e2238';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = CONFIG.palette.steelLight;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = CONFIG.palette.brassLight;
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawItems(ctx, state) {
    for (const item of state.items) {
      ctx.save();
      ctx.translate(item.x, item.y);

      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.fillStyle = CONFIG.palette.gold;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#fff4c2';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = CONFIG.palette.ruby;
      ctx.fill();

      ctx.restore();
    }
  }

  _drawRheostatNodes(ctx, state) {
    for (let i = 0; i < state.nodes.length; i++) {
      const node = state.nodes[i];
      const isSelected = i === state.selectedNodeIndex;
      const r = 22;

      ctx.save();
      ctx.translate(node.x, node.y);

      // Outer selection / hover halo
      if (isSelected || node.hovered || node.dragging) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = node.dragging ? '#fff' : CONFIG.palette.brassLight;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Dial body
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#182232';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = CONFIG.palette.brass;
      ctx.stroke();

      // Resistance arc (270 deg sweep)
      const startA = Math.PI * 0.75;
      const sweep = Math.PI * 1.5 * node.resistance;
      ctx.beginPath();
      ctx.arc(0, 0, r - 5, startA, startA + sweep);
      ctx.strokeStyle = node.resistance > 0.75 ? CONFIG.palette.amber : CONFIG.palette.bluedSteel;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Pointer needle
      const needleA = startA + sweep;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(needleA) * (r - 6), Math.sin(needleA) * (r - 6));
      ctx.strokeStyle = CONFIG.palette.brassLight;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Label & percentage
      ctx.fillStyle = '#eef2f7';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(node.resistance * 100)}Ω`, 0, r + 16);

      ctx.fillStyle = CONFIG.palette.brassLight;
      ctx.font = '10px sans-serif';
      ctx.fillText(node.label.split(' ')[1] || node.id, 0, -r - 8);

      ctx.restore();
    }
  }

  _drawSparks(ctx, state) {
    ctx.save();
    for (const s of state.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
