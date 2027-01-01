/** How the air of a world looks. Every chapter has its own. */
export interface Look {
  /** Sky from the horizon to the top. */
  horizon: string;
  /** Between horizon and top, so that two strong colours do not mix to grey. */
  haze: string;
  zenith: string;
  clouds: boolean;
  /** Where things start to fade into the distance, and where they are gone. */
  fog: readonly [number, number];
}

/** Chapter 1: a huge, warm machine hall with a glass roof. */
export const MACHINE: Look = { horizon: '#f6dcb8', haze: '#f3e6cd', zenith: '#8fc4cc', clouds: false, fog: [70, 250] };
