/** Words that are part of the scenery or of an experiment. */
import type { Props } from '../pack.ts';

export const props: Props = {
  river: [
    'Write a l|ull|aby about p|enguins',
    'Why does a thunder|storm make so much noise',
    'Tell me a story about a cater|pillar',
    'What helps against tooth|ache',
    'Plan a trip to see volcan|oes and rain|bows',
  ],
  parcels: [
    ['thunder', 37943], ['storm', 27511], ['cater', 29068], ['pillar', 77602], ['snow', 12056], ['man', 1543], ['sun', 7160], ['flower', 39853],
    ['butterfly', 56269], ['rain', 11422], ['bows', 55631], ['tooth', 26588], ['ache', 1815],
  ],
  parcelWords: ['thunderstorm', 'caterpillar', 'snowman', 'sunflower', 'butterfly', 'rainbows', 'toothache'],
  keys: [['Q', 'W', 'E', '', 'R', 'T', 'Y'], ['A', 'S', 'D', 'F', 'G', 'H', 'J'], ['Z', 'X', 'C', 'V', 'B', 'N', 'M']],
  wideKeys: { space: 'Space', shift: 'Shift', enter: 'Enter' },
  printed: {
    strip: 'the cat slept in the sun . the dog ran to the door . the little bird sang a song .',
    sheets: ['cat', 'sun', 'door', 'bird', 'song', 'dog', 'tree', 'moon'],
  },
  spots: { first: 'cat', second: 'dog', word: 'bat', pull: { hits: -0.5, ball: -0.55, dark: 0.5, cave: 0.6, sleeps: 0.5 } },
  lost: { puppy: 'city.puppy', violin: 'city.violin', queen: 'city.queen' },
  riddle: 'apple',
  streets: {
    animals: 'Animal Street', sea: 'Ocean Road', food: 'Food Street', fruit: 'Fruit Lane', weather: 'Weather Street',
    music: 'Music Street', sport: 'Sports Avenue', travel: 'Traffic Street', family: 'Family Street', feelings: 'Feelings Lane',
    body: 'Body Street', home: 'Home Street', school: 'School Street', places: 'Country Avenue', health: 'Doctor Street',
    numbers: 'Number Lane', colours: 'Colour Street', clothes: 'Clothes Street', space: 'Space Street', money: 'Money Street',
    computers: 'Computer Street', royal: 'Royal Avenue',
  },
};
