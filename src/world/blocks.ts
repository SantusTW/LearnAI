/** Every kind of block, with its colours. Colours only: the grain is added in the shader. */
export interface BlockKind {
  top: string;
  side: string;
  /** Can be seen. An invisible block still stops the player. */
  visible: boolean;
}

const kind = (top: string, side = top, visible = true): BlockKind => ({ top, side, visible });

const KINDS = {
  barrier: kind('#000', '#000', false),
  /** A wooden floor that is drawn by something else. */
  boards: kind('#000', '#000', false),
  grass: kind('#9dbb78', '#a58a60'),
  soil: kind('#a58a60'),
  rock: kind('#b3a898', '#a89c8b'),
  cream: kind('#f3e8d2', '#eadcc1'),
  path: kind('#e3d0ab', '#d3bd95'),
  plank: kind('#c99a63', '#b48450'),
  clay: kind('#d0714f', '#c06444'),
  slate: kind('#55616f', '#47525f'),
  ink: kind('#2d3742', '#26303a'),
  copper: kind('#cf9455', '#bd8345'),
  teal: kind('#4a9c95', '#3d8a84'),
  hedge: kind('#7ba067', '#6d9159'),
  bloom: kind('#eab7ae', '#dfa198'),
  gold: kind('#edc35a', '#dfb248'),
  carpet: kind('#a94d3c', '#97402f'),
  walnut: kind('#8d6247', '#7c543b'),
  parquet: kind('#dcb888', '#c79f6c'),
  concrete: kind('#c3c5c0', '#aeb1ad'),
  mint: kind('#cfe2d8', '#b9d0c5'),
  velvet: kind('#9a3038', '#86262f'),
  // Houses of the word city.
  h0: kind('#d97b5a', '#d97b5a'),
  h1: kind('#4e9fb0', '#4e9fb0'),
  h2: kind('#e6b657', '#e6b657'),
  h3: kind('#8aa95c', '#8aa95c'),
  h4: kind('#a583b5', '#a583b5'),
  h5: kind('#e09aa0', '#e09aa0'),
  h6: kind('#6c86b8', '#6c86b8'),
  h7: kind('#b98d63', '#b98d63'),
  // The ground of the town in autumn and in winter.
  leafy: kind('#cba95f', '#a58a60'),
  snow: kind('#eef3f8', '#dbe4ec'),
} satisfies Record<string, BlockKind>;

export type BlockName = keyof typeof KINDS;
const NAMES = Object.keys(KINDS) as BlockName[];

export const colorOf = (name: BlockName): string => KINDS[name].top;

/** Block number 0 is air, so names start at 1. */
export const BLOCK_LIST: readonly (BlockKind | null)[] = [null, ...NAMES.map((n) => KINDS[n])];
export const blockId = (name: BlockName): number => NAMES.indexOf(name) + 1;
