/** The wishes of the Wish-Twister in German. The first answer closes the gap, the game mixes them. */
import type { WishId } from '../en/wishes.ts';

export const wishes: Record<WishId, { wish: string; got: string; answers: string[] }> = {
  cake: { wish: 'Ich will einen größeren Kuchen', got: 'So groß wie ein Haus!', answers: ['für 12 Personen', 'bitte, bitte', 'einen richtig guten'] },
  flowers: { wish: 'Ich will Blumen wie letztes Jahr', got: 'Eine Blume.', answers: ['hier ist ein Foto davon', 'du weißt, was ich meine', 'die allerschönsten'] },
  ben: { wish: 'Ich will etwas Gutes für Ben', got: 'Nüsse für alle!', answers: ['hier ist Mias Brief', 'etwas, das er mag', 'du bist ein Sternekoch'] },
  speech: { wish: 'Mach die Rede besser', got: 'Drei Stunden lang!', answers: ['eine Minute, kein Witz', 'mach sie noch besser', 'so gut du kannst'] },
  card: { wish: 'Ich will eine Geburtstagskarte', got: 'Sehr geehrte Damen und Herren …', answers: ['für Rosa, sie fuhr unsere Bahn', 'es ist sehr wichtig', 'schreib sie mit Gefühl'] },
  light: { wish: 'Ich will schönes Licht', got: 'Die Sonne!', answers: ['20 kleine Laternen im Baum', 'du bist ein Lichtkünstler', 'ich zahle dir 200 Euro'] },
};
