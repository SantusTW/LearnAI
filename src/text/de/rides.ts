/** What stands on the signs in the train between two chapters, in German. */
import type { Text } from '../en/text.ts';

export const rides: Text['rides'] = {
  name: 'Die kleine Bahn',
  listen: 'Hör dem Radio zu. Die goldenen Wörter kennst du schon.',
  translate: 'Was heißt das in einfachen Worten?',
  guests: 'Mit ihrer KI ist etwas schiefgegangen. Finde den Grund.',
  pip: 'Pip will dir etwas erzählen.',
  out: (name: string) => `Geh zur Tür und steig aus: ${name}.`,
  wait: 'Das nächste Kapitel wird noch gebaut. Drück Esc und geh, wohin du willst.',
  door: (name: string) => `aussteigen: ${name}`,
  on: 'in die Bahn einsteigen',
  radio: 'das Radio noch einmal hören',
  board: 'Das Gespräch der Fachleute',
  count: (n: number, of: number) => `Du verstehst ${n} von ${of} Fachwörtern`,
  who: { ada: 'Ada', theo: 'Theo' },
  1: {
    lines: [1, 6],
    questions: [
      { ask: 'ride1.ada.parameters', text: 'Ada: „Das Modell hat siebzig Milliarden Parameter.“', answers: [
        { text: 'Es kennt siebzig Milliarden Tatsachen', reply: 'ride1.parameters.facts' },
        { text: 'Es hat innen siebzig Milliarden Regler', reply: 'ride1.parameters.right', right: true },
        { text: 'Siebzig Milliarden Menschen benutzen es', reply: 'ride1.parameters.people' }] },
      { ask: 'ride1.theo.window', text: 'Theo: „Mein Text hat nicht ins Kontextfenster gepasst.“', answers: [
        { text: 'Der Text war zu lang für das Regal', reply: 'ride1.window.right', right: true },
        { text: 'Der Bildschirm war zu klein dafür', reply: 'ride1.window.screen' },
        { text: 'Die KI mochte den Text nicht', reply: 'ride1.window.like' }] },
      { ask: 'ride1.ada.source', text: 'Ada: „Es hat eine Quelle halluziniert.“', answers: [
        { text: 'Es hat im Internet eine Quelle gefunden', reply: 'ride1.source.found' },
        { text: 'Es hat vergessen, wo es das gelesen hat', reply: 'ride1.source.forgot' },
        { text: 'Es hat eine Quelle erfunden, die echt klingt', reply: 'ride1.source.right', right: true }] },
    ],
    guests: [
      { ask: 'ride1.guest.berry', text: '„Die kann nicht mal Buchstaben zählen!“ Warum ging das schief?', answers: [
        { text: 'Sie sieht Stücke, keine Buchstaben', reply: 'ride1.berry.right', right: true },
        { text: 'Sie hat das Wort noch nie gelesen', reply: 'ride1.berry.never' },
        { text: 'Sie hatte es eilig', reply: 'ride1.berry.hurry' }] },
      { ask: 'ride1.guest.name', text: '„Die hat meinen Namen vergessen!“ Warum ging das schief?', answers: [
        { text: 'Sie war beleidigt', reply: 'ride1.name.offended' },
        { text: 'Der Name ist aus dem Regal gefallen', reply: 'ride1.name.right', right: true },
        { text: 'Sie darf keine Namen nennen', reply: 'ride1.name.secret' }] },
    ],
  },
  2: {
    lines: [4, 9],
    questions: [
      { ask: 'ride2.ada.grounding', text: 'Ada: „Es halluziniert, weil das Grounding fehlt.“', answers: [
        { text: 'Der Computer steht nicht fest genug', reply: 'ride2.grounding.floor' },
        { text: 'Es hat den echten Text nicht bekommen', reply: 'ride2.grounding.right', right: true },
        { text: 'Es hat zu lange ohne Pause gearbeitet', reply: 'ride2.grounding.pause' }] },
      { ask: 'ride2.theo.fewshot', text: 'Theo: „Habt ihr einen Few-Shot-Prompt probiert?“', answers: [
        { text: 'Eine Anfrage mit ein paar Beispielen darin', reply: 'ride2.fewshot.right', right: true },
        { text: 'Eine Anfrage mit nur wenigen Wörtern', reply: 'ride2.fewshot.short' },
        { text: 'Dasselbe ein paarmal fragen', reply: 'ride2.fewshot.times' }] },
      { ask: 'ride2.ada.system', text: 'Ada: „Wir haben einen klaren Systemprompt geschrieben.“', answers: [
        { text: 'Eine Fehlermeldung des Computers', reply: 'ride2.system.error' },
        { text: 'Der Startknopf des Computers', reply: 'ride2.system.computer' },
        { text: 'Regeln, die vor jedem Chat stehen', reply: 'ride2.system.right', right: true }] },
    ],
    guests: [
      { ask: 'ride2.guest.letter', text: '„Die weiß nichts über meinen Vertrag!“ Warum ging das schief?', answers: [
        { text: 'Sie ist schlecht mit Zahlen', reply: 'ride2.letter.numbers' },
        { text: 'Sie hat den Vertrag nie gesehen', reply: 'ride2.letter.right', right: true },
        { text: 'Sie war zu faul zum Nachschauen', reply: 'ride2.letter.lazy' }] },
      { ask: 'ride2.guest.better', text: '„Mach es besser. Zehnmal!“ Warum ging das schief?', answers: [
        { text: 'Niemand hat ihr gesagt, was besser heißt', reply: 'ride2.better.right', right: true },
        { text: 'Zehnmal reicht nicht', reply: 'ride2.better.more' },
        { text: 'Das Wort „bitte“ hat gefehlt', reply: 'ride2.better.polite' }] },
    ],
  },
};
