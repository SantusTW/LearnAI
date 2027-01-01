/** Everything in English. */
import type { Pack } from '../pack.ts';
import answers from './answers.json' with { type: 'json' };
import { expert } from './expert.ts';
import { props } from './props.ts';
import recordings from './recordings.json' with { type: 'json' };
import { requests } from './requests.ts';
import { en } from './text.ts';
import { voice } from './voice.ts';
import city from './wordcity.json' with { type: 'json' };
import words from './words.json' with { type: 'json' };

export const english: Pack = {
  text: en, voice, recordings, words: words as unknown as Pack['words'], expert, requests, answers, props, city: city as unknown as Pack['city'],
};
