/** Words that are part of the scenery or of an experiment, in German. */
import type { Props } from '../pack.ts';

export const props: Props = {
  river: [
    'Sch|reib ein Schl|af|li|ed über P|ingu|ine',
    'War|um macht ein Gew|itter so viel L|ä|rm',
    'Er|z|ähl mir etwas über eine R|au|pe',
    'Was hil|ft gegen Zah|ns|ch|mer|zen',
    'Plane eine Re|ise zu Vulkan|en und Reg|en|b|ö|gen',
  ],
  parcels: [
    ['Spiel', 32480], ['platz', 58648], ['Arbeits', 71265], ['zeit', 30513], ['Haus', 48475], ['auf', 51628], ['gaben', 84643],
    ['Garten', 95012], ['Wasser', 74894], ['Ap', 5345], ['fel', 59367], ['Zeit', 29931], ['ung', 2234],
  ],
  parcelWords: ['Spielplatz', 'Arbeitszeit', 'Hausaufgaben', 'Garten', 'Wasser', 'Apfel', 'Zeitung'],
  keys: [['Q', 'W', 'E', '', 'R', 'T', 'Z'], ['A', 'S', 'D', 'F', 'G', 'H', 'J'], ['Y', 'X', 'C', 'V', 'B', 'N', 'M']],
  wideKeys: { space: 'Leertaste', shift: 'Umschalt', enter: 'Enter' },
  printed: {
    strip: 'die Katze schlief in der Sonne . der Hund lief zur Tür . der kleine Vogel sang ein Lied .',
    sheets: ['Katze', 'Sonne', 'Tür', 'Vogel', 'Lied', 'Hund', 'Baum', 'Mond'],
  },
  spots: { first: 'Katze', second: 'Ente', word: 'Bank', pull: { sitzt: -0.5, Park: -0.55, Schalter: 0.5, holt: 0.5, Geld: 0.6 } },
  lost: { Welpe: 'city.puppy', Geige: 'city.violin', Königin: 'city.queen' },
  riddle: 'Jaguar',
  streets: {
    animals: 'Tierstraße', sea: 'Meerweg', food: 'Speisegasse', fruit: 'Obstgasse', weather: 'Wetterstraße',
    music: 'Musikstraße', sport: 'Sportallee', travel: 'Autostraße', family: 'Familienstraße', feelings: 'Gefühlsgasse',
    body: 'Körperstraße', home: 'Wohnstraße', school: 'Schulstraße', places: 'Länderallee', health: 'Arztstraße',
    numbers: 'Zahlengasse', colours: 'Farbenstraße', clothes: 'Kleiderstraße', space: 'Weltraumweg', money: 'Geldstraße',
    computers: 'Computerstraße', royal: 'Königsallee',
  },
};
