/** Runs before every test file: all texts, books and voices are in the language that is being tested. */
import { type Lang, use } from '../../src/text/lang.ts';

await use(process.env.GAME_LANGUAGE as Lang);
