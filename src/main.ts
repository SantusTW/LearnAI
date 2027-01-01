import '@fontsource-variable/lexend/index.css';
import './ui/style.css';
import { loadSave } from './save.ts';
import { lang, text, use, wanted } from './text/lang.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const overlay = document.querySelector<HTMLElement>('#ui')!;

/** The language comes first: everything in begin.ts already speaks it while it is loaded. */
async function start(): Promise<void> {
  await use(wanted(location.search, loadSave().lang, navigator.languages));
  document.documentElement.lang = lang;
  document.title = text.title.page;
  canvas.ariaLabel = text.title.world;
  const { begin } = await import('./begin.ts');
  await begin(canvas, overlay);
}

start().catch(async (e: unknown) => {
  console.error(e);
  const { Ui } = await import('./ui/ui.ts');
  overlay.replaceChildren();
  new Ui(overlay).message((text?.title.broken ?? '') + (e instanceof Error ? e.message : String(e)));
});
