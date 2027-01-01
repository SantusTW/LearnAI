import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { de } from './src/text/de/text.ts';
import { en } from './src/text/en/text.ts';
import { type Lang, LANGS } from './src/text/pack.ts';

const SITE = 'https://santustw.github.io/LearnAI/';
const TEXTS: Record<Lang, typeof en> = { en, de };

/** One page per language: /en/ and /de/. They are the same game, but search engines and links see the right words. */
function languagePages(): Plugin {
  const swap = (html: string, old: RegExp, now: string) => {
    if (!old.test(html)) throw new Error(`index.html: ${old} is missing`);
    return html.replace(old, now);
  };
  return {
    name: 'language-pages',
    apply: 'build',
    transformIndexHtml: () => [...LANGS.map((l) => [l, l + '/']), ['x-default', '']].map(([hreflang, path]) => ({ tag: 'link', attrs: { rel: 'alternate', hreflang: hreflang!, href: SITE + path! }, injectTo: 'head' as const })),
    writeBundle({ dir }) {
      const html = readFileSync(join(dir!, 'index.html'), 'utf8');
      for (const l of LANGS) {
        const { page, about } = TEXTS[l].title;
        let mine = swap(html, /<html lang="\w+">/, `<html lang="${l}">`);
        mine = swap(mine, /<title>[^<]*<\/title>/, `<title>${page}</title>`);
        mine = swap(mine, /(<meta name="description" content=")[^"]*/, `$1${about}`);
        mkdirSync(join(dir!, l), { recursive: true });
        writeFileSync(join(dir!, l, 'index.html'), mine);
      }
    },
  };
}

export default defineConfig({
  // The address GitHub Pages uses: https://<user>.github.io/LearnAI/
  base: '/LearnAI/',
  plugins: [languagePages()],
  build: { target: 'es2022' },
  worker: { format: 'es' },
  // Every unit test runs once in each language.
  test: {
    projects: LANGS.map((lang) => ({
      extends: true as const,
      test: { name: lang, include: ['tests/unit/**/*.test.ts'], testTimeout: 20000, env: { GAME_LANGUAGE: lang }, setupFiles: ['./tests/unit/language.ts'] },
    })),
  },
});
