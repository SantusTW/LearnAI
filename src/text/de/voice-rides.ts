/** What is said on the train between two chapters, and the talk of the two experts on the radio, in German. */
import { radioLines } from '../lines.ts';
import { expert } from './expert.ts';

export const radioVoice = radioLines(expert.talk);

export const rideVoice = {
  'ride1.in': ['Willkommen in der kleinen Bahn.', 'Sie bringt uns in die nächste Welt.', 'Und hör mal, unsere zwei Fachleute sind wieder im Radio.'],
  'ride1.heard': ['Als wir losgegangen sind, war das nur Rauschen.', 'Die goldenen Wörter sind die, die du jetzt kennst.', 'Mal sehen, ob du sie mit einfachen Worten sagen kannst.'],

  'ride1.ada.parameters': ['Das Modell hat siebzig Milliarden Parameter.'],
  'ride1.parameters.right': ['Richtig.', 'Parameter sind die Regler, die nach jedem Raten ein wenig gedreht wurden.', 'Fachleute nennen sie auch Gewichte.'],
  'ride1.parameters.facts': ['Denk an die Bibliothek.', 'Die Seiten waren danach weg. Was ist in der Maschine geblieben?', 'Versuch es noch einmal.'],
  'ride1.parameters.people': ['Nein, sie redet von dem, was in der Maschine steckt.', 'Was wurde nach jedem Raten gedreht?', 'Versuch es noch einmal.'],

  'ride1.theo.window': ['Mein Text hat nicht ins Kontextfenster gepasst.'],
  'ride1.window.right': ['Richtig.', 'Das Kontextfenster ist das Regal. Man misst es in Tokens, das sind die Stücke aus dem Häcksler.'],
  'ride1.window.screen': ['Mit dem Bildschirm hat das nichts zu tun.', 'Wo stehen alle deine Nachrichten, damit die KI sie sehen kann?', 'Versuch es noch einmal.'],
  'ride1.window.like': ['Eine KI mag einen Text nicht mehr oder weniger.', 'Denk an die Nachrichten, die heruntergefallen sind.', 'Versuch es noch einmal.'],

  'ride1.ada.source': ['Es hat eine Quelle halluziniert.'],
  'ride1.source.right': ['Genau.', 'Halluzinieren heißt, etwas zu erfinden, das richtig klingt.', 'Die Maschine merkt es nicht. Darum prüfst du nach.'],
  'ride1.source.found': ['Hätte es eine gefunden, würde sie sich nicht beschweren.', 'Denk an den Kraken, und an Links, die ins Leere führen.', 'Versuch es noch einmal.'],
  'ride1.source.forgot': ['Es hat nichts vergessen. Die Quelle gab es nie.', 'Versuch es noch einmal.'],

  'ride1.guests': ['Sehr gut. Du sprichst schon ihre Sprache.', 'Schau jetzt zu den zwei Fahrgästen da drüben.', 'Mit ihrer KI ist etwas schiefgegangen, und sie wissen nicht, warum.', 'Aber du weißt es.'],
  'ride1.guest.berry': ['Ich habe meine KI gefragt, wie oft das E in Erdbeere steht.', 'Sie hat mir eine falsche Zahl genannt!', 'Ist die dumm?'],
  'ride1.berry.right': ['Richtig.', 'Der Häcksler hatte das Wort schon zerschnitten, bevor die KI es sehen konnte.', 'Wenn sie das Wort zuerst buchstabiert, ist jeder Buchstabe ein Stück, und dann kann sie zählen.'],
  'ride1.berry.never': ['Dieses Wort hat sie schon sehr oft gelesen.', 'Aber in welcher Form kommt ein Wort bei ihr an?', 'Versuch es noch einmal.'],
  'ride1.berry.hurry': ['Eilig hat sie es nie.', 'Denk an die Klinge.', 'Versuch es noch einmal.'],
  'ride1.guest.name': ['Wir chatten schon seit Tagen, und sie war so freundlich.', 'Dann habe ich sie nach meinem Namen gefragt, und sie wusste ihn nicht mehr!'],
  'ride1.name.right': ['Richtig.', 'Der Chat war zu lang, und der Anfang ist weg.', 'Sag ihn noch einmal, dann steht er wieder im Regal.'],
  'ride1.name.offended': ['Sie hat keine Gefühle, die man verletzen könnte.', 'Denk an das volle Regal.', 'Versuch es noch einmal.'],
  'ride1.name.secret': ['Das hat ihr niemand verboten.', 'Wo stand dein Name, und wo ist er hin?', 'Versuch es noch einmal.'],

  'ride1.pip.hello': ['Hallo! Kennst du mich noch?', 'Ich bin der Roboter vom Nebelhügel. Ich heiße Pip!', 'In mir steckt jetzt eine KI. Sie funktioniert wie die, die du gebaut hast, nur viel größer.', 'Darum kann ich reden!'],
  'ride1.pip.wish': ['Meine alte Freundin Rosa wird achtzig, und ich möchte ein Fest für sie machen.', 'Aber wenn mich jemand um etwas bittet, mache ich nie, was gemeint ist.', 'Kannst du mir helfen?'],
  'ride1.end': ['Genau darum geht es in der nächsten Welt: wie man fragt.', 'Schau, wir sind da.', 'Geh zur Tür, und steig aus.'],

  'ride2.in': ['Alle setzen sich. Die Bahn fährt ab.', 'Wollen wir Radio hören?'],
  'ride2.heard': ['Schon so viel Gold.', 'Du verstehst mehr als die Hälfte von dem, was sie hier sagen.', 'Sagen wir drei neue Wörter mit einfachen Worten.'],

  'ride2.ada.grounding': ['Es halluziniert, weil das Grounding fehlt.'],
  'ride2.grounding.right': ['Richtig.', 'Das hast du mit dem Brief in der Küche gemacht.', 'Gib ihr den echten Text, dann antwortet sie daraus.'],
  'ride2.grounding.floor': ['Ground heißt zwar Boden, aber den Fußboden meint sie nicht.', 'Was hat gefehlt, als du nach dem Kuchen für Ben gefragt hast?', 'Versuch es noch einmal.'],
  'ride2.grounding.pause': ['Eine KI wird nicht müde.', 'Was hat gefehlt, als du nach dem Kuchen für Ben gefragt hast?', 'Versuch es noch einmal.'],

  'ride2.theo.fewshot': ['Habt ihr einen Few-Shot-Prompt probiert?'],
  'ride2.fewshot.right': ['Richtig.', 'Ein Shot ist ein Beispiel. Ein oder zwei davon sagen oft mehr als eine lange Beschreibung.'],
  'ride2.fewshot.short': ['Um die Länge geht es nicht.', 'Denk an die Tischkarten. Was hat dir geholfen, die nächste zu erraten?', 'Versuch es noch einmal.'],
  'ride2.fewshot.times': ['Du kannst mehrmals fragen, aber das heißt anders.', 'Denk an die Tischkarten.', 'Versuch es noch einmal.'],

  'ride2.ada.system': ['Wir haben einen klaren Systemprompt geschrieben.'],
  'ride2.system.right': ['Richtig.', 'Er steht vor jedem Chat, und oft kannst du ihn nicht sehen.', 'Darum kann dieselbe KI in zwei Apps ganz anders klingen.'],
  'ride2.system.computer': ['Nein, der Computer ist nicht gemeint.', 'Erinnere dich an den Piraten. Wer sagt einer KI, wie sie sich verhalten soll, bevor du ein Wort getippt hast?', 'Versuch es noch einmal.'],
  'ride2.system.error': ['Das ist keine Fehlermeldung.', 'Erinnere dich an den Piraten. Wer sagt einer KI, wie sie sich verhalten soll, bevor du ein Wort getippt hast?', 'Versuch es noch einmal.'],

  'ride2.guests': ['Und da sind sie wieder, zwei Fahrgäste mit einem Problem.'],
  'ride2.guest.letter': ['Ich habe meine KI gefragt, was ich für meine Wohnung zahlen muss.', 'Sie hat gesagt, dass Mieten oft zwischen achthundert und zwölfhundert liegen.', 'Aber ich habe einen Vertrag! Da steht es doch drin!'],
  'ride2.letter.right': ['Richtig.', 'Sie hat den Vertrag nie gesehen, also hat sie etwas Allgemeines gesagt.', 'Man könnte den Text in den Chat stellen. Ohne Namen und Kontonummern, bitte.'],
  'ride2.letter.numbers': ['An den Zahlen liegt es hier nicht.', 'Was hatte die KI nicht?', 'Versuch es noch einmal.'],
  'ride2.letter.lazy': ['Faul ist sie nicht.', 'Was hatte die KI nicht?', 'Versuch es noch einmal.'],
  'ride2.guest.better': ['Meine Bewerbung war nicht gut.', 'Ich habe geschrieben: Mach sie besser. Zehnmal! Jetzt ist sie zehnmal anders, aber nie so, wie ich sie will.'],
  'ride2.better.right': ['Richtig.', 'Besser kann alles heißen.', 'Kürzer, wärmer, ohne den zweiten Satz: Damit kann sie etwas anfangen.'],
  'ride2.better.more': ['Auch elfmal würde nicht helfen.', 'Was weiß die KI nicht?', 'Versuch es noch einmal.'],
  'ride2.better.polite': ['Bitte ist freundlich, aber es schließt keine Lücke.', 'Was weiß die KI nicht?', 'Versuch es noch einmal.'],

  'ride2.pip.ears': ['Das war das beste Fest im ganzen Dorf!', 'Und schau, ich habe Ohren bekommen! Ich verstehe jetzt, was die Leute meinen. Jedenfalls, wenn sie es mir sagen.'],
  'ride2.pip.wish': ['Aber eine Sache macht mich traurig.', 'Ich kann nur reden. Ich kann eine Einkaufsliste schreiben, aber einkaufen kann ich nicht.', 'Ich hätte so gern Hände.'],
  'ride2.end': ['Dann ist der nächste Halt genau richtig für dich, Pip.', 'Im Hafen reden die Roboter nicht nur. Sie tun etwas. Fachleute nennen sie Agenten.', 'Aber der Hafen wird noch gebaut.', 'Du bist so weit gekommen, wie die Schienen reichen. Danke, dass du mit uns gefahren bist!'],
} satisfies Record<string, string[]>;
