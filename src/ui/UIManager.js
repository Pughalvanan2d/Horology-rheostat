import { LEVELS } from '../levels/levelDefinitions.js';

const STORAGE_KEY = 'horology_rheostat_progress_v1';

/**
 * Manages screens (Main Menu, Level Select, Instructions, End/Pause Modal)
 * and live Gameplay HUD updates.
 */
export class UIManager {
  /**
   * @param {import('../simulation/WatchState.js').WatchState} state
   * @param {import('../audio/SoundEngine.js').SoundEngine} sound
   * @param {{ onStartLevel: (idx: number) => void, onTogglePause: () => void, onRestart: () => void }} callbacks
   */
  constructor(state, sound, callbacks) {
    this.state = state;
    this.sound = sound;
    this.callbacks = callbacks;
    this.progress = this._loadProgress();

    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      instructions: document.getElementById('screen-instructions'),
      end: document.getElementById('screen-end'),
      hud: document.getElementById('gameplay-hud'),
    };

    this.hud = {
      levelName: document.getElementById('hud-level-name'),
      timer: document.getElementById('hud-timer'),
      transfers: document.getElementById('hud-transfers'),
      stability: document.getElementById('hud-stability'),
      collisions: document.getElementById('hud-collisions'),
      slipsPill: document.getElementById('hud-slips-pill'),
      slips: document.getElementById('hud-slips'),
      warningBanner: document.getElementById('hud-warning-banner'),
      warningText: document.getElementById('hud-warning-text'),
      nodeCards: document.getElementById('hud-node-cards'),
      escapementState: document.getElementById('hud-escapement-state'),
      coilTension: document.getElementById('hud-coil-tension'),
      progressPct: document.getElementById('hud-progress-pct'),
      progressFill: document.getElementById('hud-progress-fill'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
    };

    this.endModal = {
      badge: document.getElementById('end-badge'),
      title: document.getElementById('end-title'),
      reason: document.getElementById('end-reason'),
      score: document.getElementById('end-score'),
      time: document.getElementById('end-time'),
      stability: document.getElementById('end-stability'),
      collisions: document.getElementById('end-collisions'),
      btnNext: document.getElementById('btn-end-next'),
    };

    this._nodeSliders = [];
    this._bindButtons();
    this.showMenu();
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return { unlockedLevel: 0, bestScores: {} };
  }

  _saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore storage errors
    }
  }

  _bindButtons() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.sound.unlock();
      this.callbacks.onStartLevel(0);
    });

    document.getElementById('btn-level-select').addEventListener('click', () => {
      this.sound.unlock();
      this.renderLevelSelect();
      this._showOnly('levels');
    });

    document.getElementById('btn-instructions').addEventListener('click', () => {
      this.sound.unlock();
      this._showOnly('instructions');
    });

    document.getElementById('btn-exit').addEventListener('click', () => {
      this.state.phase = 'MENU';
      this._showOnly('menu');
    });

    document.getElementById('btn-levels-back').addEventListener('click', () => this.showMenu());
    document.getElementById('btn-instructions-back').addEventListener('click', () => this.showMenu());

    this.hud.btnMute.addEventListener('click', () => {
      this.sound.unlock();
      const muted = this.sound.toggleMute();
      this.hud.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.hud.btnPause.addEventListener('click', () => this.callbacks.onTogglePause());
    document.getElementById('btn-restart-hud').addEventListener('click', () => this.callbacks.onRestart());
    document.getElementById('btn-menu-hud').addEventListener('click', () => this.showMenu());

    document.getElementById('btn-end-next').addEventListener('click', () => {
      const nextIdx = this.state.levelIndex + 1;
      if (nextIdx < LEVELS.length) {
        this.callbacks.onStartLevel(nextIdx);
      } else {
        this.showMenu();
      }
    });
    document.getElementById('btn-end-restart').addEventListener('click', () => this.callbacks.onRestart());
    document.getElementById('btn-end-menu').addEventListener('click', () => this.showMenu());
  }

  _showOnly(key) {
    Object.entries(this.screens).forEach(([k, el]) => {
      if (k === key) el.classList.remove('hidden');
      else el.classList.add('hidden');
    });
  }

  showMenu() {
    this.state.phase = 'MENU';
    this._showOnly('menu');
  }

  showGameplay() {
    this._showOnly('hud');
    this.hud.levelName.textContent = this.state.level.name;
    this.hud.slipsPill.style.display = this.state.level.hasActiveCoils ? 'flex' : 'none';
    this.hud.btnPause.textContent = '⏸';
    this.buildNodeControls();
    this.updateHUD();
  }

  renderLevelSelect() {
    const container = document.getElementById('level-cards-container');
    container.innerHTML = '';

    LEVELS.forEach((lvl, idx) => {
      const unlocked = idx <= this.progress.unlockedLevel;
      const best = this.progress.bestScores[lvl.id];

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <h3>${lvl.name}</h3>
        <p>${lvl.shortDesc}</p>
        <div class="level-meta">
          <span>Nodes: ${lvl.rheostatNodes.length}</span>
          <span>Target: ${lvl.targetTransfers}</span>
          <span>${best ? `Best: ${best}` : unlocked ? 'Ready' : 'Locked'}</span>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = unlocked ? 'Launch Calibre' : 'Complete Level 1 to Unlock';
      btn.disabled = !unlocked;
      btn.addEventListener('click', () => this.callbacks.onStartLevel(idx));

      card.appendChild(btn);
      container.appendChild(card);
    });
  }

  buildNodeControls() {
    this.hud.nodeCards.innerHTML = '';
    this._nodeSliders = [];

    this.state.nodes.forEach((node, idx) => {
      const card = document.createElement('div');
      card.className = `node-card ${idx === this.state.selectedNodeIndex ? 'selected' : ''}`;

      const top = document.createElement('div');
      top.className = 'node-card-top';
      const title = document.createElement('strong');
      title.textContent = `[${idx + 1}] ${node.label}`;
      const meta = document.createElement('span');
      meta.className = 'node-card-meta';
      meta.textContent = `${Math.round(node.targetResistance * 100)}Ω`;

      top.appendChild(title);
      top.appendChild(meta);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0.05';
      slider.max = '0.95';
      slider.step = '0.01';
      slider.value = String(node.targetResistance);

      slider.addEventListener('input', (e) => {
        this.state.selectedNodeIndex = idx;
        node.targetResistance = parseFloat(e.target.value);
        this.syncNodeControls();
      });

      card.appendChild(top);
      card.appendChild(slider);
      this.hud.nodeCards.appendChild(card);
      this._nodeSliders.push({ card, slider, meta, node });
    });
  }

  syncNodeControls() {
    this._nodeSliders.forEach((entry, idx) => {
      entry.card.classList.toggle('selected', idx === this.state.selectedNodeIndex);
      entry.slider.value = String(entry.node.targetResistance.toFixed(2));
      const conv = this.state.conveyors.find((c) => c.nodeId === entry.node.id);
      const speed = conv ? Math.round(conv.currentSpeed) : 0;
      entry.meta.textContent = `${Math.round(entry.node.resistance * 100)}Ω · ${speed}px/s`;
    });
  }

  updateHUD() {
    const { state } = this;
    const mins = Math.floor(state.elapsedTime / 60);
    const secs = Math.floor(state.elapsedTime % 60);
    this.hud.timer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    this.hud.transfers.textContent = `${state.transfers} / ${state.level.targetTransfers}`;
    this.hud.stability.textContent = `${Math.round(state.stability)}%`;
    this.hud.collisions.textContent = `${state.collisions} / ${state.level.maxCollisions}`;
    this.hud.slips.textContent = `${state.slipCount} / ${state.level.maxSlips}`;

    this.hud.escapementState.textContent = state.escapement.state;

    const maxTension = state.coils.reduce((acc, c) => Math.max(acc, c.tension), 0);
    this.hud.coilTension.textContent = `${Math.round(maxTension * 100)}%`;

    const pct = Math.min(100, Math.round((state.transfers / state.level.targetTransfers) * 100));
    this.hud.progressPct.textContent = `${pct}%`;
    this.hud.progressFill.style.width = `${pct}%`;

    if (state.warningText) {
      this.hud.warningText.textContent = state.warningText;
      this.hud.warningBanner.classList.remove('hidden');
    } else {
      this.hud.warningBanner.classList.add('hidden');
    }

    this.syncNodeControls();
  }

  showPauseModal() {
    this.hud.btnPause.textContent = '▶';
    this.endModal.badge.textContent = 'MOVEMENT PAUSED';
    this.endModal.badge.classList.remove('defeat');
    this.endModal.title.textContent = this.state.level.name;
    this.endModal.reason.textContent = 'Press Space or click Resume to continue regulating the calibre.';
    this._populateEndStats();

    this.endModal.btnNext.textContent = 'Resume';
    this.endModal.btnNext.style.display = 'block';
    this.endModal.btnNext.onclick = () => this.callbacks.onTogglePause();

    this.screens.end.classList.remove('hidden');
  }

  hidePauseModal() {
    this.hud.btnPause.textContent = '⏸';
    this.screens.end.classList.add('hidden');
  }

  showEndModal() {
    const isWin = this.state.phase === 'VICTORY';
    if (isWin) {
      const nextUnlock = Math.min(LEVELS.length - 1, this.state.levelIndex + 1);
      if (nextUnlock > this.progress.unlockedLevel) {
        this.progress.unlockedLevel = nextUnlock;
      }
      const prevBest = this.progress.bestScores[this.state.level.id] || 0;
      if (this.state.score > prevBest) {
        this.progress.bestScores[this.state.level.id] = this.state.score;
      }
      this._saveProgress();
    }

    this.endModal.badge.textContent = isWin ? 'CALIBRE STABILIZED' : 'MECHANICAL FAILURE';
    this.endModal.badge.classList.toggle('defeat', !isWin);
    this.endModal.title.textContent = isWin ? 'Level Complete' : 'Movement Halted';
    this.endModal.reason.textContent = this.state.endReason;
    this._populateEndStats();

    const hasNext = isWin && this.state.levelIndex + 1 < LEVELS.length;
    this.endModal.btnNext.style.display = hasNext ? 'block' : 'none';
    this.endModal.btnNext.textContent = 'Next Level (Level 2)';
    this.endModal.btnNext.onclick = () => this.callbacks.onStartLevel(this.state.levelIndex + 1);

    this.screens.end.classList.remove('hidden');
  }

  _populateEndStats() {
    const mins = Math.floor(this.state.elapsedTime / 60);
    const secs = Math.floor(this.state.elapsedTime % 60);
    this.endModal.score.textContent = String(this.state.score);
    this.endModal.time.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.endModal.stability.textContent = `${Math.round(this.state.stability)}%`;
    this.endModal.collisions.textContent = String(this.state.collisions);
  }
}
