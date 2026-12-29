/**
 * Handles mouse dragging directly on Canvas rheostat nodes and keyboard shortcuts.
 */
export class InputManager {
  /**
   * @param {import('../core/CanvasManager.js').CanvasManager} canvasManager
   * @param {import('../simulation/WatchState.js').WatchState} state
   * @param {{ onTogglePause: () => void, onRestart: () => void, onNodeChanged: () => void }} callbacks
   */
  constructor(canvasManager, state, callbacks) {
    this.canvasManager = canvasManager;
    this.state = state;
    this.callbacks = callbacks;

    this._dragNode = null;
    this._dragStartY = 0;
    this._dragStartVal = 0;

    this._bindEvents();
  }

  _bindEvents() {
    const canvas = this.canvasManager.canvas;

    canvas.addEventListener('pointerdown', (e) => {
      if (this.state.phase !== 'PLAYING') return;
      const world = this.canvasManager.screenToWorld(e.clientX, e.clientY);

      for (let i = 0; i < this.state.nodes.length; i++) {
        const node = this.state.nodes[i];
        const d = Math.hypot(world.x - node.x, world.y - node.y);
        if (d <= 28) {
          this.state.selectedNodeIndex = i;
          this._dragNode = node;
          node.dragging = true;
          this._dragStartY = e.clientY;
          this._dragStartVal = node.targetResistance;
          canvas.setPointerCapture(e.pointerId);
          this.callbacks.onNodeChanged();
          break;
        }
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (this._dragNode) {
        const deltaY = this._dragStartY - e.clientY;
        const nextVal = Math.max(0.05, Math.min(0.95, this._dragStartVal + deltaY / 140));
        this._dragNode.targetResistance = nextVal;
        this.callbacks.onNodeChanged();
        return;
      }

      if (this.state.phase !== 'PLAYING') {
        canvas.style.cursor = 'default';
        return;
      }

      const world = this.canvasManager.screenToWorld(e.clientX, e.clientY);
      let anyHover = false;
      for (const node of this.state.nodes) {
        const hit = Math.hypot(world.x - node.x, world.y - node.y) <= 28;
        node.hovered = hit;
        if (hit) anyHover = true;
      }
      canvas.style.cursor = anyHover ? 'grab' : 'default';
    });

    const endDrag = () => {
      if (this._dragNode) {
        this._dragNode.dragging = false;
        this._dragNode = null;
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (e) => {
      if (this.state.phase !== 'PLAYING' && this.state.phase !== 'PAUSED') return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.callbacks.onTogglePause();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        this.callbacks.onRestart();
        return;
      }

      if (this.state.phase !== 'PLAYING') return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < this.state.nodes.length) {
          this.state.selectedNodeIndex = idx;
          this.callbacks.onNodeChanged();
        }
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this._nudgeSelected(0.05);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this._nudgeSelected(-0.05);
      }
    });
  }

  _nudgeSelected(delta) {
    const node = this.state.nodes[this.state.selectedNodeIndex];
    if (!node) return;
    node.targetResistance = Math.max(0.05, Math.min(0.95, node.targetResistance + delta));
    this.callbacks.onNodeChanged();
  }
}
