/** What stands in the four books, in English. Every call of a writer makes one short story. */
import type { Books } from '../../data/books.ts';
import { one, type Story } from '../../data/stories.ts';
import { pick } from '../../ai/rng.ts';

const farm: Story = (r) => {
  const [who, food, bed] = pick(r, [
    ['cat', 'some milk|some milk|some milk|a small fish', 'mat|mat|mat|chair|wall'],
    ['cat', 'some milk|some milk|a small fish', 'mat|mat|mat|chair|roof'],
    ['dog', 'a big bone|a big bone|some water', 'floor|floor|mat|grass'],
    ['cow', 'some green grass|some green grass|some water', 'grass|grass|hill'],
    ['hen', 'some yellow corn|some yellow corn|some bread', 'nest|nest|nest|wall'],
    ['horse', 'some dry hay|some dry hay|a red apple', 'grass|grass|hill'],
  ] as const);
  const friend = one(r, 'cat|dog|cow|hen|horse|farmer|farmer');
  return [
    one(r, `the ${who} sat on the ${one(r, bed)}.|the ${who} sat on the ${one(r, bed)}.|the ${who} lived on a small farm.|one morning the ${who} woke up early.`),
    one(r, 'the sun was warm.|the sun was bright.|it was a sunny day.|it was a cold day.|the birds sang in the tree.'),
    `the ${who} was ${one(r, 'hungry|hungry|very hungry')}.`,
    one(r, `the ${who} walked to the ${one(r, 'barn|barn|field|garden|river')}.|the farmer opened the ${one(r, 'gate|gate|barn')}.`),
    one(r, `the farmer gave the ${who} ${one(r, food)}.|the ${who} found ${one(r, food)}.|the ${who} found ${one(r, food)}.`),
    one(r, `then the ${who} was happy.|then the ${who} and the ${friend} played in the ${one(r, 'field|garden|grass')}.|then the ${who} fell asleep in the ${one(r, 'barn|sun|hay')}.`),
  ];
};

const pirate: Story = (r) => {
  const who = one(r, 'captain|captain|pirate|pirate|parrot|sailor');
  return [
    one(r, `arr! the ${who} be on the ${one(r, 'ship|ship|deck|beach')}.|the old ${who} sailed the ${one(r, 'wild|deep|seven')} ${one(r, 'sea|sea|seas')}.|ahoy! the ${who} be looking for gold.`),
    one(r, `the sea be ${one(r, 'wild|wild|dark|deep')}.|the wind be ${one(r, 'strong|strong|cold')}.|a storm be coming.`),
    one(r, `arr, where be the ${one(r, 'treasure|treasure|gold|map|rum')}?|ahoy, me hearties!|raise the ${one(r, 'black flag|black flag|sails|anchor')}!`),
    one(r, `the ${who} looked at the old ${one(r, 'map|map|chest')}.|the ${who} jumped off the ${one(r, 'ship|ship|plank')}.|the ${who} shouted at the ${one(r, 'parrot|crew|crew|sailor')}.`),
    one(r, `they found the ${one(r, 'treasure|treasure|gold|chest')} on the ${one(r, 'island|island|beach')}.|the ${who} opened the chest full of ${one(r, 'gold|gold|silver')}.`),
    one(r, `arr, it be ${one(r, 'ours|ours|mine')}!|then the crew sang all night.|the ${who} be ${one(r, 'rich|rich|happy')} now, arr!`),
  ];
};

const space: Story = (r) => {
  const who = one(r, 'robot|robot|astronaut|astronaut|alien');
  return [
    one(r, `the ${who} flew to the ${one(r, 'moon|moon|moon|red planet|stars')}.|the ${who} sat in the ${one(r, 'rocket|rocket|space ship')}.|the rocket flew past the ${one(r, 'moon|moon|stars|sun')}.`),
    one(r, `space was ${one(r, 'dark|dark|quiet|cold')}.|the stars were ${one(r, 'bright|bright|far away')}.|the earth looked small and blue.`),
    one(r, `the ${who} pressed the ${one(r, 'red button|red button|green button')}.|the computer said hello to the ${who}.|the engine made a loud noise.`),
    one(r, `the rocket landed on the ${one(r, 'moon|moon|red planet')}.|the ${who} walked on the ${one(r, 'moon|moon|red planet')}.`),
    one(r, `there the ${who} met ${one(r, 'a friendly alien|a friendly alien|a tiny robot')}.|there the ${who} found ${one(r, 'a strange stone|a strange stone|a shiny light|an old robot')}.`),
    one(r, `then the ${who} flew back to the ${one(r, 'earth|earth|earth|station')}.|the ${who} sent a message to the ${one(r, 'earth|earth|station')}.`),
  ];
};

const kitchen: Story = (r) => {
  const [dish, inside] = pick(r, [
    ['soup', 'carrots|carrots|onions|salt'],
    ['cake', 'sugar|sugar|eggs|butter'],
    ['bread', 'flour|flour|salt|butter'],
    ['pie', 'apples|apples|sugar|butter'],
  ] as const);
  const who = one(r, 'cook|cook|baker|grandmother');
  return [
    one(r, `the ${who} made ${one(r, 'some|a big|a fresh')} ${dish}.|the ${who} wanted to make ${one(r, 'some|a big')} ${dish}.`),
    one(r, `first the ${who} took some ${one(r, inside)}.|first the ${who} washed the ${one(r, 'pot|pot|bowl')}.`),
    `the ${who} put the ${one(r, inside)} in the ${one(r, 'pot|bowl|bowl')}.`,
    one(r, `the ${dish} was in the oven.|the kitchen was ${one(r, 'warm|warm|hot')}.|the ${who} waited for one hour.`),
    one(r, `the ${dish} smelled ${one(r, 'good|good|sweet|wonderful')}.|the ${dish} was ${one(r, 'hot|hot|ready')}.`),
    one(r, `the children ate all the ${dish}.|everybody was full and happy.|the ${who} cut the ${dish} with a ${one(r, 'knife|knife|sharp knife')}.`),
  ];
};

/** All letters that occur. This machine reads everything in small letters. */
export const books: Books = { writers: { farm, pirate, space, kitchen }, letters: 'abcdefghijklmnopqrstuvwxyz', small: true };
