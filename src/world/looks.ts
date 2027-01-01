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
  /** Where the sun stands when it is low. */
  lowSun?: readonly [number, number, number];
  /** Other light than that of a sunny day: what the moon or the lamps of a city do. */
  light?: { sun: string; bright: number; above: string; below: string; soft: number };
}

/** Chapter 6: an open meadow on a spring morning. Its evening is the last one of the journey, and all golden. */
export const FIELD: Look = { horizon: '#fdf3d6', haze: '#d3ecee', zenith: '#58aee0', clouds: true, fog: [150, 420], evening: { horizon: '#ffcf7d', haze: '#f6a48e', zenith: '#5a5fae' }, lowSun: [-0.78, 0.3, -0.3] };

/** Chapter 5: a town on a clear day. Its "evening" is an evening in winter, when snow lies everywhere. */
export const TOWN: Look = { horizon: '#f4ecd8', haze: '#d8e8ee', zenith: '#78b6dc', clouds: true, fog: [110, 350], evening: { horizon: '#e0a9b4', haze: '#8d8cc4', zenith: '#333f7c' }, lowSun: [-0.7, 0.42, 0.36] };

/** Chapter 4: a film studio at night. Its "evening" is the hour before the lamps are on. */
export const NIGHT: Look = {
  horizon: '#5a4a86', haze: '#3a3a78', zenith: '#171d47', clouds: false, fog: [120, 380], evening: { horizon: '#33365f', haze: '#262b55', zenith: '#10163a' }, lowSun: [-0.5, 0.72, 0.5],
  light: { sun: '#c3ccff', bright: 1.25, above: '#a9b3f2', below: '#8a6f86', soft: 1.75 },
};

/** Chapter 3: a harbour by the sea. Its "evening" is the sunrise: the day begins with it. */
export const COAST: Look = { horizon: '#f3efdf', haze: '#d5e9ea', zenith: '#6fb2d4', clouds: true, fog: [110, 360], evening: { horizon: '#ffc48f', haze: '#f5b9b0', zenith: '#8a97cf' }, lowSun: [0.84, 0.34, -0.14] };

/** Chapter 2: a village in the country, late on a summer afternoon. */
export const COUNTRY: Look = { horizon: '#f9dfc0', haze: '#dcebe6', zenith: '#79b9d6', clouds: true, fog: [90, 330], evening: { horizon: '#ffb070', haze: '#f0a3a0', zenith: '#5f6fae' } };
/** Chapter 1: a huge, warm machine hall with a glass roof. */
export const MACHINE: Look = { horizon: '#f6dcb8', haze: '#f3e6cd', zenith: '#8fc4cc', clouds: false, fog: [70, 250] };
