/** Everything flat on the screen: goal, hints, cards, menu. Plain HTML. */
import type { Known } from '../data/expert-words.ts';
import type { SaveData, Settings } from '../save.ts';
import { COFFEE_CODE } from '../parts/coffee.ts';
import { type Lang, lang, LANGS, LANGUAGES, text } from '../text/lang.ts';

type Child = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}
function button(label: string, cls: string, click: () => void): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', click);
  return b;
}

export interface Goal {
  room: string;
  text: string;
  step: number;
  steps: number;
  done: boolean;
}
export interface Card {
  name: string;
  body: string;
  deeper: string;
  real: string;
}
export interface TitleInfo {
  begun: boolean;
  chapter: number;
  /** Without an address, a stop only shows how far the player is. */
  stops: { id: number; address: string | null; done: boolean }[];
  words: Known;
  onStart: () => void;
  onLang: (l: Lang) => void;
}
export interface MenuInfo {
  words: Known;
  why: { says: string; why: string; try: string }[];
  onMap: () => void;
  rooms: { name: string; done: boolean; go: () => void }[];
  cards: Card[];
  save: SaveData;
  onSettings: (s: Settings) => void;
  onLang: (l: Lang) => void;
  onReset: () => void;
  onClose: () => void;
}

export class Ui {
  private readonly root: HTMLElement;
  private readonly goalBox = el('section', 'goal');
  private readonly hintBox = el('div', 'hint');
  private readonly heldBox = el('div', 'held');
  private readonly toastBox = el('div', 'toast');
  private readonly captionBox = el('div', 'caption');
  captionsOn = true;
  private readonly cross = el('div', 'cross');
  private readonly meterBox = el('div', 'meter');
  private readonly meterParts = [el('span'), el('strong'), el('i'), el('div', 'knobs')] as const;
  private meterKey = '';
  /** Set by whoever shows the meter in this frame. */
  meterWanted = false;
  private readonly fade = el('div', 'fade');
  /** Lies over the world while somebody looks through a telescope, and while time runs backwards. */
  private readonly lens = el('div', 'lens');
  private readonly past = el('div', 'past', el('i'));
  private readonly tunnel = el('div', 'tunnel');
  private layer: HTMLElement | null = null;
  private goalKey = '';
  private hintKey = '';
  private toastTimer = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.goalBox.setAttribute('aria-live', 'polite');
    this.toastBox.setAttribute('role', 'status');
    const [name, number, bar, knobs] = this.meterParts;
    this.meterBox.append(name, number, el('div', 'bar', bar), knobs);
    root.append(this.lens, this.past, this.tunnel, this.cross, this.goalBox, this.hintBox, this.heldBox, this.meterBox, el('div', 'below', this.toastBox, this.captionBox), this.fade);
  }

  scope(on: boolean): void {
    this.root.classList.toggle('scope', on);
  }
  rewinding(on: boolean): void {
    this.root.classList.toggle('rewind', on);
  }
  /** While the next world is built, it is dark in the tunnel. */
  dark(words: string | null): void {
    this.tunnel.classList.toggle('on', words !== null);
    if (words !== null) this.tunnel.replaceChildren(el('p', '', words));
  }
  playing(on: boolean): void {
    this.root.classList.toggle('playing', on);
  }

  goal(g: Goal): void {
    const key = JSON.stringify(g);
    if (key === this.goalKey) return;
    this.goalKey = key;
    const dots = el('div', 'dots');
    for (let i = 1; i <= g.steps; i++) dots.append(el('i', g.done || i < g.step ? 'full' : i === g.step ? 'now' : ''));
    const head = el('header', '', el('h2', '', g.room));
    if (g.steps > 1) {
      dots.setAttribute('role', 'img');
      dots.setAttribute('aria-label', g.done ? text.ui.done : text.ui.step(g.step, g.steps));
      head.append(dots);
    }
    this.goalBox.replaceChildren(head, el('p', '', g.text), el('footer', '', el('kbd', '', 'T'), ` ${text.ui.again} `, el('kbd', '', 'X'), ` ${text.ui.skip} `, el('kbd', '', 'H'), ` ${text.ui.readKey}`));
    this.goalBox.classList.remove('fresh');
    void this.goalBox.offsetWidth;
    this.goalBox.classList.add('fresh');
  }

  hint(what: string | null): void {
    const key = what ?? '';
    if (key === this.hintKey) return;
    this.hintKey = key;
    this.cross.classList.toggle('on', what !== null);
    this.hintBox.classList.toggle('show', what !== null);
    if (what !== null) this.hintBox.replaceChildren(el('kbd', '', text.ui.click), ` ${what}`);
  }

  held(what: string | null, readable: boolean): void {
    this.heldBox.classList.toggle('show', what !== null);
    if (what === null) return;
    this.heldBox.replaceChildren(el('strong', '', text.ui.holding(what)), el('span', '', text.ui.drop));
    if (readable) this.heldBox.append(el('span', '', text.ui.read));
  }

  toast(message: string, seconds = 5): void {
    this.toastBox.textContent = message;
    this.toastBox.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastBox.classList.remove('show'), seconds * 1000);
  }

  /** Subtitles. A name in front if somebody else than the guide speaks. */
  caption(sentence: string | null, who = ''): void {
    const on = sentence !== null && this.captionsOn;
    this.captionBox.classList.toggle('show', on);
    const key = who + '|' + sentence;
    if (!on || this.captionKey === key) return;
    this.captionKey = key;
    this.captionBox.classList.toggle('other', who !== '');
    this.captionBox.replaceChildren(...(who ? [el('b', '', who)] : []), sentence);
  }
  private captionKey = '';

  /** A number with a bar at the top of the screen. Null hides it. */
  meter(label: string | null, value = 0, of = 100): void {
    this.meterWanted = label !== null;
    const key = label === null ? '' : `${label} ${value}`;
    if (key === this.meterKey) return;
    this.meterKey = key;
    this.meterBox.classList.toggle('show', label !== null);
    if (label === null) return;
    const [name, number, bar] = this.meterParts;
    name.textContent = label;
    number.textContent = String(value);
    bar.style.width = `${(100 * value) / of}%`;
  }

  /**
   * Knobs below the meter. `at` is how far each one is turned, in degrees. `from` shows
   * how far the last turn went. The best place is at the top, marked only if `best` is true.
   */
  knobs(list: readonly { at: number; from?: number }[], best: boolean): void {
    const row = this.meterParts[3];
    if (row.childElementCount !== list.length) {
      row.replaceChildren(...list.map((_, i) => {
        const one = el('div');
        one.innerHTML = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46"/><path class="best"/><path class="turn"/><g><circle r="30"/><line y1="-10" y2="-42"/></g></svg>';
        one.append(el('span', '', text.ui.knob(i + 1)));
        return one;
      }));
    }
    const slice = (a: number, b: number, r: number) => {
      const [x, y] = [a, b].map((d) => [Math.sin((d * Math.PI) / 180) * r, -Math.cos((d * Math.PI) / 180) * r].map((n) => n.toFixed(1)).join(' ')) as [string, string];
      return `M0 0L${x}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${y}Z`;
    };
    list.forEach(({ at, from }, i) => {
      const svg = row.children[i]!.firstElementChild!;
      svg.querySelector('.best')!.setAttribute('d', best ? slice(-16, 16, 46) : '');
      svg.querySelector('.turn')!.setAttribute('d', from === undefined || Math.abs(at - from) < 1 ? '' : slice(from, at, 46));
      svg.querySelector('g')!.setAttribute('transform', `rotate(${at.toFixed(1)})`);
    });
  }

  /** Asks for a short text. */
  ask(name: string, label: string, go: string, longest: number, onDone: (what: string | null) => void): void {
    const input = el('input');
    Object.assign(input, { type: 'text', maxLength: longest, autocomplete: 'off', spellcheck: false });
    const form = el('form', 'ask', el('label', '', label, input), el('button', 'main', go), button(text.ui.close, 'plain', () => onDone(null)));
    form.addEventListener('keydown', (e) => {
      // The world must not hear it, or it would open the menu.
      if (e.code !== 'Escape') return;
      e.stopPropagation();
      onDone(null);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const what = input.value.trim();
      if (what) onDone(what);
      else input.focus();
    });
    this.show(el('div', 'layer', el('article', 'card note', el('h2', '', name), form)), input);
  }

  blink(): void {
    this.fade.classList.remove('go');
    void this.fade.offsetWidth;
    this.fade.classList.add('go');
  }

  get open(): boolean {
    return this.layer !== null;
  }

  close(): void {
    this.layer?.remove();
    this.layer = null;
  }

  private show(layer: HTMLElement, focus?: HTMLElement): void {
    this.close();
    this.layer = layer;
    this.root.append(layer);
    focus?.focus({ preventScroll: true });
  }

  title(info: TitleInfo): void {
    const t = text.title;
    const keys = el('dl', 'keys');
    for (const [k, what] of t.keys) keys.append(el('div', '', el('dt', '', ...k.split(' ').map((c) => el('kbd', '', c))), el('dd', '', what)));
    const start = button(info.begun ? t.resume : t.start, 'main', info.onStart);
    const stops = el('ol', 'stops');
    for (const s of info.stops) {
      const name = text.chapters[s.id - 1]!;
      const here = s.id === info.chapter;
      const dot = el('i', '', s.done ? '✓' : String(s.id));
      const stop = el(here ? 'b' : s.address ? 'a' : 'div', '', dot, el('span', '', name));
      if (stop instanceof HTMLAnchorElement) Object.assign(stop, { href: s.address, ariaLabel: t.stop(s.id, name) });
      if (here) stop.setAttribute('aria-current', 'step');
      stops.append(el('li', `${s.done ? 'done' : ''} ${here ? 'here' : ''}`, stop));
    }
    const map = el('nav', 'map', stops, el('p', '', t.words(info.words.known.length, info.words.of)));
    if (info.stops.some((s) => s.address)) map.append(el('small', 'test', t.testing));
    map.setAttribute('aria-label', t.map);
    this.show(el('div', 'layer title', el('div', 'intro', el('h1', '', t.name), el('p', 'line', t.lines[info.chapter - 1] ?? t.lines[0]!), el('p', 'chapter', t.chapter(info.chapter, text.chapters[info.chapter - 1]!)), start, keys), languages(info.onLang), el('div', 'foot', map, coffee())));
  }

  message(what: string): void {
    this.show(el('div', 'layer title', el('div', 'intro', el('h1', '', text.title.name), el('p', 'line', what))));
  }

  /** A page to write on. Nothing of it is kept here. */
  write(w: { name: string; hint: string; value: string; ok: string; note: string; onDone: (value: string) => void }): void {
    const area = el('textarea');
    area.value = w.value;
    area.placeholder = w.hint;
    area.rows = 6;
    area.maxLength = 1200;
    area.setAttribute('aria-label', w.name);
    const ok = button(w.ok, 'main', () => w.onDone(area.value));
    this.show(el('div', 'layer', el('article', 'card note', el('h2', '', w.name), el('p', 'quiet', w.hint), area, el('p', 'quiet', w.note), ok)), area);
  }

  note(name: string, lines: string[], onClose: () => void): void {
    const ok = button(text.ui.close, 'main', onClose);
    this.show(el('div', 'layer', el('article', 'card note', el('h2', '', name), el('div', 'pages', ...lines.map((l) => el('p', '', l))), ok)), ok);
  }

  menu(info: MenuInfo): void {
    const u = text.ui;
    const rooms = el('ul', 'rooms');
    for (const r of info.rooms) rooms.append(el('li', '', button((r.done ? '✓ ' : '') + r.name, r.done ? 'room done' : 'room', r.go)));
    const found = el('div', 'found');
    if (info.cards.length === 0) found.append(el('p', 'quiet', u.nothingYet));
    for (const c of info.cards) found.append(el('details', '', el('summary', '', c.name), el('p', '', c.body), more(c)));

    const words = el('dl', 'words');
    for (const w of info.words.known) words.append(el('div', '', el('dt', '', w.word), el('dd', '', w.plain)));
    const why = el('div', 'found');
    for (const r of info.why) why.append(el('details', '', el('summary', '', text.quote(r.says)), el('p', '', r.why, ' ', el('b', '', u.tip), ` ${r.try}`)));
    const toMap = button(u.map, 'plain', info.onMap);

    const s = { ...info.save.settings };
    const slider = (label: string, key: 'mouse' | 'angle' | 'volume' | 'voice', min: number, max: number, step: number) => {
      const input = el('input');
      Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step) });
      input.value = String(s[key]);
      input.addEventListener('input', () => {
        s[key] = Number(input.value);
        info.onSettings({ ...s });
      });
      return el('label', '', el('span', '', label), input);
    };
    const captions = el('input');
    captions.type = 'checkbox';
    captions.checked = s.captions;
    captions.addEventListener('change', () => {
      s.captions = captions.checked;
      info.onSettings({ ...s });
    });
    const reset = button(u.reset, 'plain', () => {
      if (reset.dataset.sure) info.onReset();
      else {
        reset.dataset.sure = '1';
        reset.textContent = u.resetSure;
      }
    });
    const resume = button(u.resume, 'main', info.onClose);
    const credits = el('a', 'credits', u.credits);
    Object.assign(credits, { href: `${import.meta.env.BASE_URL}licences.txt`, target: '_blank', rel: 'noopener' });
    this.show(
      el('div', 'layer', el('article', 'card menu',
        el('h2', '', u.menu), resume,
        el('h3', '', u.rooms), rooms,
        el('h3', '', u.found), found,
        el('h3', '', `${u.words} (${info.words.known.length}/${info.words.of})`), info.words.known.length ? words : el('p', 'quiet', u.noWords),
        el('h3', '', u.why), info.why.length ? why : el('p', 'quiet', u.noWhy),
        el('h3', '', u.settings), el('div', 'settings', el('div', 'row', el('span', '', u.language), languages(info.onLang)), slider(u.mouse, 'mouse', 0.2, 3, 0.1), slider(u.angle, 'angle', 55, 100, 1), slider(u.volume, 'volume', 0, 1, 0.05), slider(u.voice, 'voice', 0, 1, 0.05), el('label', '', el('span', '', u.captions), captions)),
        el('div', 'ends', toMap, reset, credits))),
      resume,
    );
  }
}

/** All languages, each in its own words. There is room for many. */
function languages(choose: (l: Lang) => void): HTMLElement {
  const list = el('select', '', ...LANGS.map((l) => Object.assign(el('option', '', LANGUAGES[l]), { value: l, lang: l })));
  list.value = lang;
  list.setAttribute('aria-label', text.ui.language);
  list.addEventListener('change', () => choose(list.value as Lang));
  const row = el('div', 'langs');
  row.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M3.4 8.5h17.2M3.4 15.5h17.2"/></svg>';
  row.append(list);
  return row;
}

/** For people who want to say thank you: a link, and the same as a code for the phone. */
function coffee(): HTMLElement {
  const c = text.coffee;
  const code = el('img');
  Object.assign(code, { src: COFFEE_CODE, alt: c.code, width: 124, height: 124 });
  const link = el('a', '', c.button);
  Object.assign(link, { href: c.link, target: '_blank', rel: 'noopener' });
  return el('aside', 'coffee', code, el('div', '', el('p', '', c.line), link));
}

function more(c: Card): HTMLElement {
  return el('div', 'more',
    el('details', '', el('summary', '', text.ui.deeper), el('p', '', c.deeper)),
    el('details', '', el('summary', '', text.ui.real), el('p', '', c.real)));
}
