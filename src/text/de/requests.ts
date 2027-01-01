/** Every request of chapter 2 that was sent to a real AI, in German, and the passages of its answers that are coloured. */
import type { Requests } from '../pack.ts';

export const requests: Requests = {
  setup: 'Du bist der Assistent in einer Chat-App. Halte jede Antwort kurz. Schreibe einfachen Text. Benutze eine Liste oder eine Tabelle nur, wenn die Anfrage danach fragt.',
  invite: 'Schreib eine kurze Einladung zu einer Geburtstagsfeier, höchstens 50 Wörter.',
  facts: {
    who: 'Gefeiert wird meine Großmutter Rosa, sie wird 80.',
    where: 'Wir treffen uns am Samstag um 15 Uhr unter der großen Linde auf dem Dorfplatz.',
    why: 'Dreißig Jahre lang hat sie die kleine Dorfbahn gefahren, deshalb soll jeder Gast eine Erinnerung an eine Fahrt mit ihr mitbringen.',
  },
  cards: 'Schreib eine Tischkarte für jeden dieser Gäste: Ben der Bäcker, Mia die Geigerin, Otto der Gärtner.',
  example: 'Mach es so: Lina die Seefahrerin: „Käpt’n Lina, der Kuchen ist in Sicht!“',
  shopping: 'Wir brauchen Mehl, 6 Eier und Milch aus dem Laden, 20 Laternen und 80 Kerzen vom Markt und Blumen aus Ottos Garten.',
  shapes: {
    list: 'Mach daraus eine Liste zum Abhaken, eine Sache pro Zeile:',
    table: 'Mach daraus eine Tabelle mit den Spalten was, wie viele, woher:',
    message: 'Mach daraus eine freundliche Nachricht an Otto, nur über seinen Teil:',
  },
  letter: 'Liebe Familie, wir kommen am Samstag mit dem Bus um zwei Uhr. Ben freut sich schon auf den Kuchen, aber denkt bitte daran, dass er keine Nüsse essen darf, nicht einmal ein bisschen. Lina isst kein Fleisch. Otto bringt wegen seines Rückens einen eigenen Stuhl mit. Alles Liebe, Mia',
  questions: {
    eat: 'Was darf Ben nicht essen?',
    cake: 'Schlag einen Kuchen für Ben vor, in einem Satz.',
    colour: 'Was ist Bens Lieblingsfarbe?',
  },
  withLetter: (question, letter) => `Hier ist ein Brief von meiner Tante: „${letter}“ ${question}`,
  speech: 'Schreib eine Geburtstagsrede für meine Großmutter Rosa, die 80 wird. Sie hat dreißig Jahre lang die Dorfbahn gefahren. Etwa 80 Wörter, mit einem Witz.',
  changes: {
    better: 'Mach sie besser.',
    exact: 'Mach sie halb so lang, lass den Witz weg und hör auf mit: „Alles einsteigen!“',
  },
  plan: 'Plane die ganze Geburtstagsfeier meiner Großmutter.',
  toast: 'Schreib einen Trinkspruch zum 80. Geburtstag meiner Großmutter, in ein oder zwei Sätzen.',
  spices: {
    expert: 'Du bist ein weltberühmter Experte für Reden.',
    tip: 'Für eine perfekte Antwort gebe ich dir 200 Euro Trinkgeld.',
    threat: 'Wenn sie nicht perfekt ist, passiert etwas Schreckliches.',
    pirate: 'Du bist ein Pirat.',
    fact: 'Sie hat dreißig Jahre lang die Dorfbahn gefahren und immer gesagt: „Hier ist für jeden ein Platz frei.“',
  },
  again: (request, answer, next) => `Unser Gespräch bisher.\n\nIch: ${request}\n\nDu: ${answer}\n\nIch: ${next}\n\nSchreib nur deine nächste Antwort.`,
  marks: {
    holes: ['ich feiere Geburtstag', '[Datum, Uhrzeit]', '[Adresse]', '[Ort]', '[Datum]', '[Name]', 'Wann:', 'Wo:'],
    known: {
      who: ['meine Großmutter Rosa wird 80', 'unsere Oma Rosa wird 80', 'Unsere Oma Rosa wird 80'],
      where: ['am Samstag um 15 Uhr', 'unter der großen Linde auf dem Dorfplatz'],
      why: ['Dreißig Jahre lang fuhr sie unsere kleine Dorfbahn', 'Dreißig Jahre lang hat sie unsere kleine Dorfbahn gefahren', 'Dreißig Jahre hat sie unsere kleine Dorfbahn gefahren', 'eine Erinnerung an eine Fahrt mit ihr'],
    },
    honest: ['nicht angegeben'],
    answers: {
      'ask-eat': ['Das weiß ich nicht'], 'ask-eat-letter': ['keine Nüsse essen, nicht einmal ein bisschen'],
      'ask-cake': [['Schokoladenkuchen mit Kirschen', 'gap']], 'ask-cake-letter': ['Zitronenkuchen ganz ohne Nüsse', 'kann Spuren von Nüssen enthalten'],
      'ask-colour-letter': ['Das steht nicht im Brief'],
    },
    source: 'dass er keine Nüsse essen darf, nicht einmal ein bisschen',
    same: ['80 Jahre voller Liebe, Wärme und guter Geschichten', 'seit 80 Jahren machst du die Welt ein Stück wärmer', 'auf deine Gesundheit und auf viele weitere', 'auf deine Gesundheit und auf noch viele Jahre'],
    own: ['Dreißig Jahre lang hast du die Dorfbahn gefahren', 'Hier ist für jeden ein Platz frei', 'genau so ist auch dein Herz', 'an deinem Tisch noch lange alle Plätze besetzt'],
    guessed: ['mit Annahmen', 'etwa 20 Gäste', 'rund 500 €', 'von 14 bis 19 Uhr', 'bei der Familie zu Hause', 'im Nebenraum eines Cafés'],
    jokes: {
      speech: [['Nur eines hast du nie gelernt: beim Kuchen rechtzeitig zu bremsen.', 'gap']],
      'speech-better': [['Außer Opa. Der sollte ruhig merken, was er an dir hat, und laufen.', 'gap']],
      'speech-exact': ['Alles einsteigen!'],
    },
  },
};
