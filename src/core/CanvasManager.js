/**
 * Manages responsive, high-DPI HTML5 Canvas sizing and world <-> screen transforms.
 */
export class CanvasManager {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} worldRadius
   */
  constructor(canvas, worldRadius = 270) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.worldRadius = worldRadius;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.scale = 1;

    this._resizeObserver = new ResizeObserver(() => this.resize());
    if (this.canvas.parentElement) {
      this._resizeObserver.observe(this.canvas.parentElement);
    }
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    const minDim = Math.min(this.width, this.height);
    this.scale = minDim / (this.worldRadius * 2.15);
  }

  beginFrame() {
    const { ctx, width, height, dpr, scale } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
  }

  /**
   * Converts client pointer coordinates to centered world coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left - this.width / 2;
    const sy = clientY - rect.top - this.height / 2;
    return {
      x: sx / this.scale,
      y: sy / this.scale,
    };
  }

  destroy() {
    this._resizeObserver.disconnect();
  }
}
