import { CONFIG } from './core/config.js';
import { CanvasManager } from './core/CanvasManager.js';
import { SimulationLoop } from './core/SimulationLoop.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { WatchState } from './simulation/WatchState.js';
import { MechanicsEngine } from './simulation/MechanicsEngine.js';
import { WatchRenderer } from './render/WatchRenderer.js';
import { InputManager } from './ui/InputManager.js';
import { UIManager } from './ui/UIManager.js';

function bootstrap() {
  const canvas = document.getElementById('horology-canvas');
  if (!canvas) {
    throw new Error('Could not find #horology-canvas element.');
  }

  const canvasManager = new CanvasManager(canvas, CONFIG.simulation.worldRadius);
  const sound = new SoundEngine();
  const state = new WatchState();
  const engine = new MechanicsEngine(state, sound);
  const renderer = new WatchRenderer(canvasManager);

  let ui = null;

  const startLevel = (idx) => {
    sound.unlock();
    state.loadLevel(idx);
    state.phase = 'PLAYING';
    loop.setPaused(false);
    ui.showGameplay();
  };

  const togglePause = () => {
    if (state.phase === 'PLAYING') {
      state.phase = 'PAUSED';
      loop.setPaused(true);
      ui.showPauseModal();
    } else if (state.phase === 'PAUSED') {
      state.phase = 'PLAYING';
      loop.setPaused(false);
      ui.hidePauseModal();
    }
  };

  const restartLevel = () => {
    startLevel(state.levelIndex);
  };

  ui = new UIManager(state, sound, {
    onStartLevel: startLevel,
    onTogglePause: togglePause,
    onRestart: restartLevel,
  });

  engine.setOnEndCallback(() => {
    ui.showEndModal();
  });

  new InputManager(canvasManager, state, {
    onTogglePause: togglePause,
    onRestart: restartLevel,
    onNodeChanged: () => ui.syncNodeControls(),
  });

  const loop = new SimulationLoop({
    fixedDt: CONFIG.simulation.fixedDt,
    maxFrameDt: CONFIG.simulation.maxFrameDt,
    onUpdate: (dt) => {
      engine.update(dt);
    },
    onRender: () => {
      renderer.render(state);
      if (state.phase === 'PLAYING') {
        ui.updateHUD();
      }
    },
  });

  loop.start();
}

bootstrap();
