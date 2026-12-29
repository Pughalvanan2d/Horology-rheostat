import { CONFIG } from '../core/config.js';

/**
 * Binds DOM controls and updates live horological telemetry readouts.
 */
export class RheostatControls {
  /**
   * @param {import('../simulation/WatchState.js').WatchState} state
   * @param {import('../core/SimulationLoop.js').SimulationLoop} loop
   */
  constructor(state, loop) {
    this.state = state;
    this.loop = loop;

    this.els = {
      rheostatSlider: document.getElementById('rheostat-slider'),
      rheostatValue: document.getElementById('rheostat-value'),
      windingBtn: document.getElementById('winding-btn'),
      torqueValue: document.getElementById('torque-value'),
      togglePlayBtn: document.getElementById('toggle-play-btn'),
      stepBtn: document.getElementById('step-btn'),
      resetBtn: document.getElementById('reset-btn'),
      debugToggle: document.getElementById('debug-overlay-toggle'),
      hudFps: document.getElementById('hud-fps'),
      hudVph: document.getElementById('hud-vph'),
      hudReserve: document.getElementById('hud-reserve'),
      hudStatus: document.getElementById('hud-status'),
      telemBalance: document.getElementById('telem-balance'),
      telemEscape: document.getElementById('telem-escape'),
      telemFourth: document.getElementById('telem-fourth'),
      telemCenter: document.getElementById('telem-center'),
    };

    this._bindEvents();
    this.syncControlsFromState();
  }

  _bindEvents() {
    this.els.rheostatSlider.addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      this.state.rheostatLevel = Number.isFinite(value) ? value : 1.0;
      this.els.rheostatValue.textContent = `${this.state.rheostatLevel.toFixed(2)}×`;
    });

    this.els.windingBtn.addEventListener('click', () => {
      this.state.windMainspring(1.0);
      this.updateTelemetry();
    });

    this.els.togglePlayBtn.addEventListener('click', () => {
      const paused = this.loop.togglePaused();
      this.els.togglePlayBtn.textContent = paused ? 'Resume' : 'Pause';
      this.els.hudStatus.textContent = paused ? 'PAUSED' : 'RUNNING';
    });

    this.els.stepBtn.addEventListener('click', () => {
      if (!this.loop.isPaused) {
        this.loop.setPaused(true);
        this.els.togglePlayBtn.textContent = 'Resume';
        this.els.hudStatus.textContent = 'PAUSED';
      }
      this.loop.stepOnce();
      this.updateTelemetry();
    });

    this.els.resetBtn.addEventListener('click', () => {
      this.state.reset();
      this.syncControlsFromState();
      this.updateTelemetry();
    });

    this.els.debugToggle.addEventListener('change', (e) => {
      this.state.showDebugOverlay = Boolean(e.target.checked);
    });
  }

  syncControlsFromState() {
    this.els.rheostatSlider.value = String(this.state.rheostatLevel);
    this.els.rheostatValue.textContent = `${this.state.rheostatLevel.toFixed(2)}×`;
    this.els.debugToggle.checked = this.state.showDebugOverlay;
  }

  updateFps(fps) {
    this.els.hudFps.textContent = String(fps);
  }

  updateTelemetry() {
    const { state } = this;
    const reservePct = state.powerReserve * 100;
    const torqueFactor = state.powerReserve > 0 ? 0.65 + 0.35 * Math.sqrt(state.powerReserve) : 0;
    const effectiveVph = Math.round(CONFIG.simulation.nominalVph * state.rheostatLevel * torqueFactor);

    this.els.torqueValue.textContent = `${reservePct.toFixed(0)}%`;
    this.els.hudReserve.textContent = `${reservePct.toFixed(1)}%`;
    this.els.hudVph.textContent = `${effectiveVph.toLocaleString()} vph`;

    this.els.telemBalance.textContent = this._fmtDeg(state.balance.angle);
    this.els.telemEscape.textContent = this._fmtDeg(state.gears.escape.angle);
    this.els.telemFourth.textContent = this._fmtDeg(state.gears.fourth.angle);
    this.els.telemCenter.textContent = this._fmtDeg(state.gears.center.angle);
  }

  _fmtDeg(rad) {
    const deg = (((rad * 180) / Math.PI) % 360 + 360) % 360;
    return `${deg.toFixed(1)}°`;
  }
}
