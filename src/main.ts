import './style.css';
import { CvstodiaGameEngine } from './game/worldAndCombat';
import { GameUiController } from './ui/hudAndForge';

const asciiCanvas = document.getElementById('ascii-canvas') as HTMLCanvasElement;
const overlayCanvas = document.getElementById('overlay-canvas') as HTMLCanvasElement;
const uiLayer = document.getElementById('ui-layer') as HTMLElement;

let ui: GameUiController | null = null;

const engine = new CvstodiaGameEngine(asciiCanvas, overlayCanvas, {
  onHudUpdate: (snap) => {
    ui?.updateHud(snap);
    document.body.classList.toggle('in-combat', engine.gameStarted && !engine.pausedForModal);
  },
  onBanner: (title, subtitle, tone) => {
    ui?.showBanner(title, subtitle, tone);
  },
  onDialogue: (payload, onClose) => {
    ui?.openDialogue(payload, onClose);
  },
  onRelicFound: (relic) => {
    ui?.openRelicFound(relic);
  },
  onAltarOpen: () => {
    ui?.openAltarModal();
  },
  onCutscene: (scene, onDone) => {
    ui?.openCutscene(scene, onDone);
  },
  onStoryChoice: (choice) => {
    ui?.openStoryChoice(choice);
  },
});

ui = new GameUiController(uiLayer, engine);
ui.updateHud(engine.getHudSnapshot());

window.addEventListener('resize', () => {
  engine.resize(window.innerWidth, window.innerHeight);
});

engine.start();
