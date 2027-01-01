/**
 * What stands in the four books, in German. Every call of a writer makes one short story.
 * Sentences begin with a small letter, so that a capital letter always means a thing.
 */
import { pick } from '../../ai/rng.ts';
import type { Books } from '../../data/books.ts';
import { one, type Story } from '../../data/stories.ts';

/** "die Katze", and "gab der Katze". */
type Who = readonly [who: string, to: string];

const farm: Story = (r) => {
  const [who, to, food, bed] = pick(r, [
    ['die Katze', 'der Katze', 'etwas Milch|etwas Milch|etwas Milch|einen kleinen Fisch', 'der Matte|der Matte|der Matte|dem Stuhl|der Mauer'],
    ['die Katze', 'der Katze', 'etwas Milch|etwas Milch|einen kleinen Fisch', 'der Matte|der Matte|dem Stuhl|dem Dach'],
    ['der Hund', 'dem Hund', 'einen großen Knochen|einen großen Knochen|etwas Wasser', 'dem Boden|dem Boden|der Matte|der Wiese'],
    ['die Kuh', 'der Kuh', 'etwas grünes Gras|etwas grünes Gras|etwas Wasser', 'der Wiese|der Wiese|dem Hügel'],
    ['die Henne', 'der Henne', 'etwas gelben Mais|etwas gelben Mais|etwas Brot', 'dem Nest|dem Nest|dem Nest|der Mauer'],
    ['das Pferd', 'dem Pferd', 'etwas trockenes Heu|etwas trockenes Heu|einen roten Apfel', 'der Wiese|der Wiese|dem Hügel'],
  ] as const);
  const friend = one(r, 'die Katze|der Hund|die Kuh|die Henne|das Pferd|der Bauer|der Bauer');
  return [
    one(r, `${who} saß auf ${one(r, bed)}.|${who} saß auf ${one(r, bed)}.|${who} lebte auf einem kleinen Hof.|eines Morgens wachte ${who} früh auf.`),
    one(r, 'die Sonne war warm.|die Sonne war hell.|es war ein sonniger Tag.|es war ein kalter Tag.|die Vögel sangen im Baum.'),
    `${who} war ${one(r, 'hungrig|hungrig|sehr hungrig')}.`,
    one(r, `${who} lief ${one(r, 'zur Scheune|zur Scheune|zum Feld|in den Garten|zum Fluss')}.|der Bauer öffnete ${one(r, 'das Tor|das Tor|die Scheune')}.`),
    one(r, `der Bauer gab ${to} ${one(r, food)}.|${who} fand ${one(r, food)}.|${who} fand ${one(r, food)}.`),
    one(r, `dann war ${who} glücklich.|dann spielten ${who} und ${friend} ${one(r, 'auf dem Feld|im Garten|im Gras')}.|dann schlief ${who} ${one(r, 'in der Scheune|in der Sonne|im Heu')} ein.`),
  ];
};

const pirate: Story = (r) => {
  const who = one(r, 'Kapitän|Kapitän|Pirat|Pirat|Papagei|Matrose');
  return [
    one(r, `arr! der ${who} stand ${one(r, 'auf dem Schiff|auf dem Schiff|auf dem Deck|am Strand')}.|der alte ${who} segelte über ${one(r, 'das wilde Meer|das tiefe Meer|das weite Meer|die sieben Meere')}.|ahoi! der ${who} suchte nach Gold.`),
    one(r, `das Meer war ${one(r, 'wild|wild|dunkel|tief')}.|der Wind war ${one(r, 'stark|stark|kalt')}.|ein Sturm zog auf.`),
    one(r, `arr, wo ist ${one(r, 'der Schatz|der Schatz|das Gold|die Karte|der Rum')}?|ahoi, ihr Landratten!|${one(r, 'hisst die schwarze Flagge|hisst die schwarze Flagge|hisst die Segel|lichtet den Anker')}!`),
    one(r, `der ${who} schaute auf die alte ${one(r, 'Karte|Karte|Truhe')}.|der ${who} sprang ${one(r, 'vom Schiff|vom Schiff|von der Planke')}.|der ${who} rief nach ${one(r, 'dem Papagei|der Mannschaft|der Mannschaft')}.`),
    one(r, `sie fanden ${one(r, 'den Schatz|den Schatz|das Gold|die Truhe')} ${one(r, 'auf der Insel|auf der Insel|am Strand')}.|der ${who} öffnete die Truhe voller ${one(r, 'Gold|Gold|Silber')}.`),
    one(r, `arr, der Schatz gehört ${one(r, 'uns|uns|mir')}!|dann sang die Mannschaft die ganze Nacht.|der ${who} war nun ${one(r, 'reich|reich|glücklich')}, arr!`),
  ];
};

const space: Story = (r) => {
  const [who, to] = pick<Who>(r, [['der Roboter', 'dem Roboter'], ['der Roboter', 'dem Roboter'], ['die Astronautin', 'der Astronautin'], ['die Astronautin', 'der Astronautin'], ['der Außerirdische', 'dem Außerirdischen']]);
  return [
    one(r, `${who} flog ${one(r, 'zum Mond|zum Mond|zum Mond|zum Mond|zum roten Planeten|zu den Sternen')}.|${who} flog ${one(r, 'zum Mond|zum Mond|zum roten Planeten')}.|${who} saß ${one(r, 'in der Rakete|in der Rakete|im Raumschiff')}.|die Rakete flog ${one(r, 'am Mond|am Mond|an den Sternen|an der Sonne')} vorbei.`),
    one(r, `das All war ${one(r, 'dunkel|dunkel|still|kalt')}.|die Sterne waren ${one(r, 'hell|hell|weit weg')}.|die Erde war klein und blau.`),
    one(r, `${who} drückte den ${one(r, 'roten Knopf|roten Knopf|grünen Knopf')}.|der Computer sagte hallo zu ${to}.|der Motor machte ein lautes Geräusch.`),
    one(r, `die Rakete landete auf dem ${one(r, 'Mond|Mond|roten Planeten')}.|${who} lief über den ${one(r, 'Mond|Mond|roten Planeten')}.`),
    one(r, `dort traf ${who} ${one(r, 'einen freundlichen Außerirdischen|einen freundlichen Außerirdischen|einen winzigen Roboter')}.|dort fand ${who} ${one(r, 'einen seltsamen Stein|einen seltsamen Stein|ein helles Licht|einen alten Roboter')}.`),
    one(r, `dann flog ${who} zurück zur ${one(r, 'Erde|Erde|Erde|Station')}.|${who} schickte eine Nachricht an die ${one(r, 'Erde|Erde|Station')}.`),
  ];
};

const kitchen: Story = (r) => {
  const { dish, a, all, made, make, hot, end, inside } = pick(r, [
    { dish: 'die Suppe', a: 'eine große|eine frische', all: 'die ganze Suppe', made: 'kochte', make: 'kochen', hot: 'auf dem Herd', end: 'rührte die Suppe mit einem Löffel', inside: 'ein paar Karotten=die Karotten|ein paar Karotten=die Karotten|ein paar Zwiebeln=die Zwiebeln|etwas Salz=das Salz' },
    { dish: 'der Kuchen', a: 'einen großen|einen frischen', all: 'den ganzen Kuchen', made: 'backte', make: 'backen', hot: 'im Ofen', end: 'schnitt den Kuchen', inside: 'etwas Zucker=den Zucker|etwas Zucker=den Zucker|ein paar Eier=die Eier|etwas Butter=die Butter' },
    { dish: 'das Brot', a: 'ein großes|ein frisches', all: 'das ganze Brot', made: 'backte', make: 'backen', hot: 'im Ofen', end: 'schnitt das Brot', inside: 'etwas Mehl=das Mehl|etwas Mehl=das Mehl|etwas Salz=das Salz|etwas Butter=die Butter' },
    { dish: 'die Torte', a: 'eine große|eine frische', all: 'die ganze Torte', made: 'backte', make: 'backen', hot: 'im Ofen', end: 'schnitt die Torte', inside: 'ein paar Äpfel=die Äpfel|ein paar Äpfel=die Äpfel|etwas Zucker=den Zucker|etwas Butter=die Butter' },
  ]);
  const who = one(r, 'die Köchin|die Köchin|der Bäcker|die Großmutter');
  const name = dish.split(' ')[1]!;
  const knife = end.startsWith('schnitt') ? ` mit einem ${one(r, 'Messer|Messer|scharfen Messer')}` : '';
  return [
    one(r, `${who} ${made} ${one(r, a)} ${name}.|${who} wollte ${one(r, a)} ${name} ${make}.`),
    one(r, `zuerst nahm ${who} ${one(r, inside).split('=')[0]!}.|zuerst wusch ${who} ${one(r, 'den Topf|den Topf|die Schüssel')}.`),
    `${who} gab ${one(r, inside).split('=')[1]!} in ${one(r, 'den Topf|die Schüssel|die Schüssel')}.`,
    one(r, `${dish} war ${hot}.|die Küche war ${one(r, 'warm|warm|heiß')}.|${who} wartete eine Stunde.`),
    one(r, `${dish} roch ${one(r, 'gut|gut|süß|wunderbar')}.|${dish} war ${one(r, 'heiß|heiß|fertig')}.`),
    one(r, `die Kinder aßen ${all}.|alle waren satt und glücklich.|${who} ${end}${knife}.|${who} ${end}${knife}.`),
  ];
};

const SMALL = 'abcdefghijklmnopqrstuvwxyzäöüß';
/** Capital letters stay, because in German they show what is a thing. */
export const books: Books = { writers: { farm, pirate, space, kitchen }, letters: SMALL + SMALL.slice(0, -1).toUpperCase(), small: false };
