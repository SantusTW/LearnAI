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
  /** The same sky when the sun goes down. Only worlds with a real sky have one. */
  evening?: { horizon: string; haze: string; zenith: string };
}

/** Chapter 2: a village in the country, late on a summer afternoon. */
export const COUNTRY: Look = { horizon: '#f9dfc0', haze: '#dcebe6', zenith: '#79b9d6', clouds: true, fog: [90, 330], evening: { horizon: '#ffb070', haze: '#f0a3a0', zenith: '#5f6fae' } };
/** Chapter 1: a huge, warm machine hall with a glass roof. */
export const MACHINE: Look = { horizon: '#f6dcb8', haze: '#f3e6cd', zenith: '#8fc4cc', clouds: false, fog: [70, 250] };
