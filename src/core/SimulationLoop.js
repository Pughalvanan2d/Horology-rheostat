/**
 * Fixed-timestep simulation loop with rAF rendering, pause/step support, and FPS tracking.
 */
export class SimulationLoop {
  /**
   * @param {object} options
   * @param {number} options.fixedDt - Fixed physics timestep in seconds.
   * @param {number} options.maxFrameDt - Maximum elapsed time per frame to prevent spiral of death.
   * @param {(dt: number) => void} options.onUpdate - Called once per fixed physics tick.
   * @param {(alpha: number) => void} options.onRender - Called once per animation frame.
   * @param {(fps: number) => void} [options.onTelemetry] - Called ~twice per second with measured FPS.
   */
  constructor({ fixedDt, maxFrameDt, onUpdate, onRender, onTelemetry }) {
    this.fixedDt = fixedDt;
    this.maxFrameDt = maxFrameDt;
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.onTelemetry = onTelemetry;

    this.isRunning = false;
    this.isPaused = false;
    this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;

    // FPS measurement
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this.fps = 60;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.isRunning = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
    if (!this.isPaused) {
      this._lastTime = performance.now();
    }
  }

  togglePaused() {
    this.setPaused(!this.isPaused);
    return this.isPaused;
  }

  /**
   * Advances simulation by a single fixed physics step (useful when paused).
   */
  stepOnce() {
    this.onUpdate(this.fixedDt);
    this.onRender(0);
  }

  _tick(now) {
    if (!this.isRunning) return;

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;
    const frameDt = Math.min(Math.max(rawDt, 0), this.maxFrameDt);

    // FPS tracking
    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      if (this.onTelemetry) {
        this.onTelemetry(this.fps);
      }
    }

    if (!this.isPaused) {
      this._accumulator += frameDt;
      while (this._accumulator >= this.fixedDt) {
        this.onUpdate(this.fixedDt);
        this._accumulator -= this.fixedDt;
      }
    }

    const alpha = this._accumulator / this.fixedDt;
    this.onRender(alpha);

    this._rafId = requestAnimationFrame(this._tick);
  }
}
