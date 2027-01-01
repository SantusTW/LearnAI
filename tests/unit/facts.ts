/** What is true in one language only: examples for the tests, and facts that the guide names. */
import { type Lang, lang } from '../../src/text/lang.ts';

interface Facts {
  /** Words next to each other in the word city, which the guide names. */
  neighbours: [string, string[]][];
  /** The word with two meanings, and the group of words it does not stand next to. */
  riddle: { first: string[]; not: string };
  /** Beginnings of sentences, and how the ready-trained machine goes on. */
  trained: [string, string][];
  /** Text that the chopper has to glue together again, with a word that is not in the books. */
  odd: string[];
  unknown: string;
  reading: [string, string];
  /** A sentence from the kitchen book, and the last six pieces of it. */
  kitchen: { text: string; seen: string[]; start: string; same: [number, number] };
  /** An English and a German word for the beginning of any story. */
  article: string;
}
const FACTS: Record<Lang, Facts> = {
  en: {
    neighbours: [['puppy', ['dog']], ['violin', ['piano', 'guitar']], ['queen', ['princess', 'king', 'crown']], ['apple', ['software', 'computer']], ['doctor', ['nurse']], ['nurse', ['doctor']]],
    riddle: { first: ['computer', 'software'], not: 'fruit' },
    trained: [['the cat sat on the', ' mat'], ['the robot flew to the', ' moon']],
    odd: [' the strawberry was 7 years old!', " don't zzyzx, ok?", 'a  b'],
    unknown: ' strawberry',
    reading: [' the cat sat. it slept!¶', 'The cat sat. It slept!'],
    kitchen: { text: 'the cook put the butter in the', seen: ['cook', 'put', 'the', 'butter', 'in', 'the'], start: 'the cook cut the', same: [2, 5] },
    article: 'the',
  },
  de: {
    neighbours: [['Welpe', ['Hund']], ['Geige', ['Klavier', 'Gitarre']], ['Königin', ['Prinzessin', 'König', 'Krone']], ['Jaguar', ['Sportwagen', 'Auto']], ['Arzt', ['Krankenhaus']], ['Krankenhaus', ['Arzt']]],
    riddle: { first: ['Auto', 'Sportwagen'], not: 'animals' },
    trained: [['die Katze saß auf der', ' Matte'], ['der Roboter flog zum', ' Mond']],
    odd: [' die Erdbeere war 7 Jahre alt!', ' ähm, zzyzx, ok?', 'a  b'],
    unknown: ' Erdbeere',
    reading: [' die Katze saß. sie schlief!¶', 'Die Katze saß. Sie schlief!'],
    kitchen: { text: 'die Köchin gab die Butter in die', seen: ['Köchin', 'gab', 'die', 'Butter', 'in', 'die'], start: 'die Köchin schnitt', same: [2, 5] },
    article: 'die',
  },
};
export const facts = FACTS[lang];
