# LearnAI
On this WebSide you can learn how AI works.

You do not read about it, you walk through it: a 3D block world in the browser where every
room is one part of an AI. A voice guides you while you play, with subtitles, and at the end of
every room you answer a question yourself. So you hear it, read it and do it.

## Chapter 1: How AI works

| Room | You | You find out |
|---|---|---|
| Next word | choose words like an AI does | it writes one piece at a time |
| Feed it | feed books to an empty machine | it learns from what it reads |
| Foggy hill | find the deepest of three holes in the fog | it learns step by step towards fewer mistakes, and can get stuck on the way |
| The chopper | cut words, then read them the way an AI does | it reads pieces, not letters |
| Word city | bring lost words home | it turns words into places |
| Spotlights | shine light on the words that matter | the words around a word decide what it means |
| The short shelf | chat until the AI forgets your name | it only sees what is on its shelf |
| Trust or check? | look up three answers, sort six jobs | the more it matters, the more you check |
| Build your AI | put all parts together, feed it books, let it write | how everything works together |
| The Know-It-All | throw true answers at a giant machine that is always wrong | what you remember from the rooms |

## Chapter 2: How to ask

A village, where you prepare a birthday party with the help of an AI.

| Place | You | You find out |
|---|---|---|
| The gaps | let a robot build a table, first with almost no order | what you leave out, the AI guesses |
| Background | add what only you know to an invitation | it needs to know who it is for, and why |
| Show it | play the AI yourself, without and with an example | one example says more than a description |
| Bring the letter | ask about an allergy, without and with the letter | give it the text instead of hoping that it knows |
| Step by step | check a tower of guesses block by block | small steps, and say exactly what to change |
| Magic words | weigh famous tricks against one true sentence | there are no magic words, information counts |
| Your own request | write one for your real life and take it with you | how to use all of this |
| The Wish-Twister | throw the missing piece at a genie that gets every wish wrong | what you remember from the places |

## One thread through the whole game

A little train connects the chapters. On its radio, two experts talk about AI. At the beginning it is
noise. Every word that you have learned lights up, until you can follow the whole talk. The plan for all
six chapters is in [docs/journey.md](docs/journey.md).

## What is real

The machines in chapter 1 are real: a very small language model learns in your browser while you watch.
The answers in chapter 2 are real too: they were recorded from a real AI and are shown word for word, with
its name and the date. What was made up for the game says so.
Nothing you do or write leaves your computer.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run dev
```

Then open the address it prints. Use a computer with a keyboard and a mouse.
The game captures the mouse so you can look around. **Esc gives it back.**

## For developers

| Command | What it does |
|---|---|
| `npm run typecheck` | checks the types |
| `npm test` | tests the model, movement and saving |
| `npm run e2e` | builds the site and plays all rooms in a hidden Chrome |
| `node scripts/answers.ts` | asks a real AI again after changing `src/data/requests.ts`; the script explains what it needs |
| `npm run pretrain` | trains the machine of room 1 again; needed after changing the books |
| `node scripts/voice.ts <voice tool>` | records the voices again after changing `src/text/voice-en.ts`; the script explains how to get the voice tool |

- `src/ai` the language model, without any 3D
- `src/world` blocks, light, movement
- `src/worlds` one file per chapter: its surroundings and its rooms, `src/chapters.ts` lists them
- `src/rooms` one file per room, `src/rooms/two` those of chapter 2, `src/places` what they look like
- `src/text/en.ts` every text on the screen, `src/text/voice-en.ts` everything the guide says; copy both to add a language

Browser tests must keep `tests/e2e/fake-mouse-capture.js`. Without it they take over the real mouse.

## Sources

The full licence texts are in `public/licences.txt`, which is part of the site.

Word city uses [GloVe](https://nlp.stanford.edu/projects/glove/) word data (Pennington, Socher and
Manning, 2014), public domain under the PDDL. The pieces and numbers in the chopper room are `cl100k_base`,
the ones OpenAI published for GPT-4 in [tiktoken](https://github.com/openai/tiktoken), under the MIT license. The footsteps are recordings, all public domain (CC0),
cut and made equally loud: grass and stone from
[Fantozzi's Footsteps](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone), gravel by
[Ali_6868](https://freesound.org/people/Ali_6868/packs/21608/), wood from
[Kenney's RPG sounds](https://kenney.nl/assets/rpg-audio). The voices were made with
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), under the Apache 2.0 license. The typeface is Lexend, under the SIL Open Font License.
