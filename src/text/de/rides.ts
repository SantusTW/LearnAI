/** What stands on the signs in the train between two chapters, in German. */
import type { Text } from '../en/text.ts';

export const rides: Text['rides'] = {
  name: 'Die kleine Bahn',
  listen: 'Hör dem Radio zu. Die goldenen Wörter kennst du schon.',
  translate: 'Was heißt das in einfachen Worten?',
  guests: 'Mit ihrer KI ist etwas schiefgegangen. Finde den Grund.',
  pip: 'Pip will dir etwas erzählen.',
  out: (name: string) => `Geh zur Tür und steig aus: ${name}.`,
  door: (name: string) => `aussteigen: ${name}`,
  on: 'in die Bahn einsteigen',
  choose: 'Wohin willst du? Such dir auf der Karte eine Haltestelle aus.',
  ask: 'Wohin willst du?',
  next: (name: string) => `Nächster Halt: ${name}`,
  to: (name: string) => `fahren nach: ${name}`,
  here: 'hier',
  exit: 'Ausgang',
  closed: (name: string, done: number, of: number) => `geschlossen: erst „${name}“ schaffen (${done} von ${of})`,
  stuck: 'Keine Verbindung zur nächsten Welt. Die Bahn bleibt hier stehen.',
  whole: 'Ganze Fahrt (Test)',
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
  3: {
    lines: [8, 12],
    questions: [
      { ask: 'ride3.ada.loop', text: 'Ada: „Der Agent arbeitet in einem Loop.“', answers: [
        { text: 'Er sagt immer wieder dasselbe', reply: 'ride3.loop.same' },
        { text: 'Er denkt, handelt und schaut, bis das Ziel erreicht ist', reply: 'ride3.loop.right', right: true },
        { text: 'Er fährt im Kreis', reply: 'ride3.loop.circles' }] },
      { ask: 'ride3.theo.injection', text: 'Theo: „Und wenn eine Webseite eine Prompt Injection versteckt?“', answers: [
        { text: 'Ein Virus, der den Computer kaputt macht', reply: 'ride3.injection.virus' },
        { text: 'Werbung, die niemand sehen will', reply: 'ride3.injection.advert' },
        { text: 'Ein Befehl an die KI, versteckt im Text', reply: 'ride3.injection.right', right: true }] },
      { ask: 'ride3.ada.rag', text: 'Ada: „Dann kommt RAG dazu.“', answers: [
        { text: 'Es sucht die passenden Seiten, bevor es antwortet', reply: 'ride3.rag.right', right: true },
        { text: 'Es wird gründlich geputzt', reply: 'ride3.rag.cloth' },
        { text: 'Es bekommt einen schnelleren Computer', reply: 'ride3.rag.faster' }] },
    ],
    guests: [
      { ask: 'ride3.guest.inbox', text: '„Er hat alle meine E-Mails gelöscht!“ Warum ging das schief?', answers: [
        { text: 'Es waren zu viele E-Mails für ihn', reply: 'ride3.inbox.many' },
        { text: 'Er konnte löschen, und niemand musste Ja sagen', reply: 'ride3.inbox.right', right: true },
        { text: 'Er wollte ärgern', reply: 'ride3.inbox.annoy' }] },
      { ask: 'ride3.guest.hotel', text: '„Er hat die ganze Nacht gesucht, und ich bekam die Rechnung!“ Warum ging das schief?', answers: [
        { text: 'Er hatte kein Ende und keine Grenze', reply: 'ride3.hotel.right', right: true },
        { text: 'In Rom gibt es zu viele Hotels', reply: 'ride3.hotel.rome' },
        { text: 'Er war zu langsam', reply: 'ride3.hotel.slow' }] },
    ],
  },
  4: {
    lines: [11, 14],
    questions: [
      { ask: 'ride4.ada.diffusion', text: 'Ada: „Seine Bilder kommen aus einem Diffusionsmodell.“', answers: [
        { text: 'Es entfernt Rauschen, bis ein Bild da ist', reply: 'ride4.diffusion.right', right: true },
        { text: 'Es sucht in einem großen Fotoalbum', reply: 'ride4.diffusion.search' },
        { text: 'Es mischt Farben wie ein Maler', reply: 'ride4.diffusion.colours' }] },
      { ask: 'ride4.theo.multimodal', text: 'Theo: „Ist es multimodal?“', answers: [
        { text: 'Kann es viele Sprachen?', reply: 'ride4.multimodal.languages' },
        { text: 'Läuft es auf vielen Computern?', reply: 'ride4.multimodal.computers' },
        { text: 'Kann es auch mit Bildern und Ton arbeiten?', reply: 'ride4.multimodal.right', right: true }] },
      { ask: 'ride4.ada.watermark', text: 'Ada: „Jedes Bild hat ein Wasserzeichen.“', answers: [
        { text: 'Den Beweis, dass das Bild stimmt', reply: 'ride4.watermark.true' },
        { text: 'Ein verstecktes Zeichen: von einer KI gemacht', reply: 'ride4.watermark.right', right: true },
        { text: 'Einen Fleck von einem Wasserglas', reply: 'ride4.watermark.spot' }] },
    ],
    guests: [
      { ask: 'ride4.guest.clock', text: '„Die Uhr zeigt immer zehn nach zehn!“ Warum ging das schief?', answers: [
        { text: 'Sechs Uhr ist ihr zu früh', reply: 'ride4.clock.early' },
        { text: 'Zwanzigmal reicht nicht', reply: 'ride4.clock.more' },
        { text: 'Sie malt, was sie am häufigsten gesehen hat', reply: 'ride4.clock.right', right: true }] },
      { ask: 'ride4.guest.call', text: '„Es war ihre Stimme!“ Warum ging das schief?', answers: [
        { text: 'Eine Stimme beweist nichts, und niemand hat zurückgerufen', reply: 'ride4.call.right', right: true },
        { text: 'Die Tochter hat es vergessen', reply: 'ride4.call.forgot' },
        { text: 'Die Ohren sind nicht gut genug', reply: 'ride4.call.ears' }] },
    ],
  },
  5: {
    lines: [13, 16],
    questions: [
      { ask: 'ride5.theo.bias', text: 'Theo: „Und der Bias?“', answers: [
        { text: 'Braucht es zu lange für eine Antwort?', reply: 'ride5.bias.slow' },
        { text: 'Ist es ungerecht zu manchen Menschen?', reply: 'ride5.bias.right', right: true },
        { text: 'Steht der Computer schief?', reply: 'ride5.bias.crooked' }] },
      { ask: 'ride5.ada.alignment', text: 'Ada: „Besser, seit der letzten Runde Alignment.“', answers: [
        { text: 'Es hat gelernt, sich so zu verhalten, wie Menschen es wollen', reply: 'ride5.alignment.right', right: true },
        { text: 'Es hat noch viel mehr Bücher gelesen', reply: 'ride5.alignment.books' },
        { text: 'Die Computer stehen jetzt in einer geraden Linie', reply: 'ride5.alignment.line' }] },
      { ask: 'ride5.ada.inference', text: 'Ada: „Die Inferenz ist billig.“', answers: [
        { text: 'Das Training war billig', reply: 'ride5.inference.train' },
        { text: 'Es war ein Sonderangebot', reply: 'ride5.inference.sale' },
        { text: 'Es kostet nicht viel, es zu benutzen', reply: 'ride5.inference.right', right: true }] },
    ],
    guests: [
      { ask: 'ride5.guest.fish', text: '„Sie fand meine Idee genial!“ Warum ging das schief?', answers: [
        { text: 'Sie sagt, was man gern hört', reply: 'ride5.fish.right', right: true },
        { text: 'Sie weiß nichts über Fische', reply: 'ride5.fish.fish' },
        { text: 'Die Schirme hatten die falsche Farbe', reply: 'ride5.fish.colour' }] },
      { ask: 'ride5.guest.tennis', text: '„Sie lädt nur Leute ein, die Tennis spielen!“ Warum ging das schief?', answers: [
        { text: 'Sie ist ein Fan von Tennis', reply: 'ride5.tennis.fan' },
        { text: 'Wer Tennis spielt, arbeitet besser', reply: 'ride5.tennis.better' },
        { text: 'Sie hat aus alten Entscheidungen gelernt', reply: 'ride5.tennis.right', right: true }] },
    ],
  },
};
