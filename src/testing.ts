/**
 * Online, only the train leads from chapter to chapter. On the computer of somebody who works on the
 * game, every chapter can be opened by hand as well.
 *
 * Only the name `localhost` counts. The address 127.0.0.1 is the same computer, but there the game
 * behaves exactly as it does online, so that both can be tried with one and the same build.
 */
export const testing = typeof location !== 'undefined' && location.hostname === 'localhost';
