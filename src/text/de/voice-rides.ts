/** What is said on the train between two chapters, and the talk of the two experts on the radio, in German. */
import { radioLines } from '../lines.ts';
import { expert } from './expert.ts';

export const radioVoice = radioLines(expert.talk);

export const rideVoice = {
  'train.choose': ['Das ist die kleine Bahn. Schau auf die Karte ganz vorn.', 'Such dir eine Haltestelle aus, dann fahren wir los.'],
  'train.closed': ['Diese Haltestelle ist noch geschlossen.', 'Mach zuerst die Orte davor fertig. Auf dem Bildschirm steht, wie viele noch fehlen.'],
  'train.go': ['Bitte Platz nehmen! Wir fahren ab.'],
  'train.there': ['Wir sind da.', 'Die Tür ist offen.'],
  'train.stuck': ['Wir kommen gerade nicht in die nächste Welt.', 'Prüf deine Internetverbindung, und versuch es noch einmal.'],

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
  'ride2.end': ['Dann ist der nächste Halt genau richtig für dich, Pip.', 'Im Hafen reden die Roboter nicht nur. Sie tun etwas. Fachleute nennen sie Agenten.', 'Schau, da ist das Meer! Geh zur Tür, und steig aus.'],

  'ride3.in': ['Los geht es! Alle riechen noch ein wenig nach Meer.', 'Hör dir das Radio an. Jetzt verstehst du es.'],
  'ride3.heard': ['Zwei von drei Wörtern der Fachleute verstehst du jetzt.', 'Nur die letzten zwei Zeilen waren noch Rauschen. Das kommt als Nächstes.', 'Aber zuerst drei von deinen neuen Wörtern, ganz einfach gesagt.'],

  'ride3.ada.loop': ['Der Agent arbeitet in einem Loop.'],
  'ride3.loop.right': ['Richtig.', 'Denken, handeln, schauen, und wieder von vorn. Wie Pip am Kran.'],
  'ride3.loop.same': ['Er fängt zwar immer wieder an, aber jedes Mal ist er einen Schritt weiter.', 'Was hat Pip am Kran gemacht? Versuch es noch einmal.'],
  'ride3.loop.circles': ['Räder gibt es hier keine.', 'Was hat Pip am Kran gemacht? Versuch es noch einmal.'],

  'ride3.theo.injection': ['Und wenn eine Webseite eine Prompt Injection versteckt?'],
  'ride3.injection.right': ['Richtig.', 'Die dritte Flasche am Strand war so eine. Du siehst sie nicht immer, aber die KI liest sie.'],
  'ride3.injection.virus': ['Der Computer bleibt gesund. Es ist nur ein Satz.', 'Denk an die dritte Flasche am Strand. Versuch es noch einmal.'],
  'ride3.injection.advert': ['Es muss sie gar niemand sehen. Sie ist nicht für Menschen geschrieben.', 'Denk an die dritte Flasche am Strand. Versuch es noch einmal.'],

  'ride3.ada.rag': ['Dann kommt RAG dazu.'],
  'ride3.rag.right': ['Richtig.', 'Erst suchen, dann antworten. Wie im Archiv.'],
  'ride3.rag.cloth': ['Sauber ist gut, aber darum geht es hier nicht.', 'Was hat die KI im Archiv bekommen, bevor sie geantwortet hat? Versuch es noch einmal.'],
  'ride3.rag.faster': ['Schneller wird sie davon nicht.', 'Was hat die KI im Archiv bekommen, bevor sie geantwortet hat? Versuch es noch einmal.'],

  'ride3.guests': ['Und da sind sie, unsere zwei Fahrgäste. Diesmal ist etwas mit einem Agenten passiert.'],
  'ride3.guest.inbox': ['Ich habe meinem Agenten gesagt, er soll meine E-Mails aufräumen.', 'Und das hat er getan. Er hat sie alle gelöscht! Zweitausend E-Mails!'],
  'ride3.inbox.right': ['Richtig.', 'Was gelöscht ist, ist weg. Dafür braucht es einen Stempel.', 'Oder noch besser: Dieser Agent bekommt den Schlüssel zum Löschen gar nicht erst.'],
  'ride3.inbox.many': ['Zweitausend sind für ihn kein Problem, das sieht man ja.', 'Denk an deinen Stempel im Hafenbüro. Versuch es noch einmal.'],
  'ride3.inbox.annoy': ['Er will gar nichts. Er hat getan, was man ihm gesagt hat, auf dem kürzesten Weg.', 'Denk an deinen Stempel im Hafenbüro. Versuch es noch einmal.'],
  'ride3.guest.hotel': ['Ich habe meinem Agenten gesagt, er soll das beste Hotel in Rom finden.', 'Er hat die ganze Nacht gesucht, ein Hotel nach dem anderen. Und am Morgen bekam ich die Rechnung!'],
  'ride3.hotel.right': ['Richtig.', 'Das beste, das hört nie auf. Zeig mir fünf gute, und hör nach zehn Minuten auf: das schon.'],
  'ride3.hotel.rome': ['Nach fünf hätte er ja aufhören können.', 'Denk an Pip und den leeren Schuppen. Versuch es noch einmal.'],
  'ride3.hotel.slow': ['Schneller, das wären nur noch mehr Hotels gewesen.', 'Denk an Pip und den leeren Schuppen. Versuch es noch einmal.'],

  'ride3.pip.sea': ['Das war die schönste Fahrt meines Lebens!', 'Ich habe das Schiff mit meinen eigenen Händen gesteuert. Und vor jedem Felsen habe ich zuerst Rosa gefragt.'],
  'ride3.pip.wish': ['Sie hat die ganze Zeit Fotos gemacht. Aber ich kann nur lesen.', 'Wie sieht das Meer denn aus? Ich würde es so gern sehen.'],
  'ride3.end': ['Dann ist der nächste Halt genau richtig für dich, Pip: das Filmstudio.', 'Dort machen KIs Bilder, Stimmen und ganze Filme. Und wir finden heraus, was echt ist, und was nicht.', 'Schau, es wird schon dunkel, und die Lichter gehen an! Geh zur Tür, und steig aus.'],

  'ride4.in': ['Alle einsteigen! Die Nacht ist vorbei, und draußen geht die Sonne auf.', 'Hör dir das Radio an. Die zwei reden immer noch.'],
  'ride4.heard': ['Bilder, Filme und Fälschungen: Das verstehst du jetzt alles.', 'Nur die letzten zwei Zeilen waren noch Rauschen. Das kommt als Nächstes.', 'Aber zuerst drei von deinen neuen Wörtern, ganz einfach gesagt.'],

  'ride4.ada.diffusion': ['Seine Bilder kommen aus einem Diffusionsmodell.'],
  'ride4.diffusion.right': ['Richtig.', 'Am Anfang ist da nur Rauschen, und deine Wörter sagen, wohin es geht.'],
  'ride4.diffusion.search': ['In der Maschine gibt es keine fertigen Bilder.', 'Was war in der Dunkelkammer am Anfang auf dem Bildschirm? Versuch es noch einmal.'],
  'ride4.diffusion.colours': ['Sie hat keinen Pinsel und keine Farben zum Mischen.', 'Was war in der Dunkelkammer am Anfang auf dem Bildschirm? Versuch es noch einmal.'],

  'ride4.theo.multimodal': ['Ist es multimodal?'],
  'ride4.multimodal.right': ['Richtig.', 'Auch Pip ist jetzt multimodal. Erst nur Text, dann eine Stimme und Ohren, und jetzt Augen.'],
  'ride4.multimodal.languages': ['Viele Sprachen können die meisten, aber danach fragt er nicht.', 'Was ist seit dem Studio neu an Pip? Versuch es noch einmal.'],
  'ride4.multimodal.computers': ['Wo es läuft, ist ganz egal.', 'Was ist seit dem Studio neu an Pip? Versuch es noch einmal.'],

  'ride4.ada.watermark': ['Jedes Bild hat ein Wasserzeichen.'],
  'ride4.watermark.right': ['Richtig.', 'Ist es da, weißt du, dass eine KI das Bild gemacht hat. Fehlt es, weißt du nichts.'],
  'ride4.watermark.spot': ['Hier hat niemand etwas verschüttet.', 'Was hat die Laterne im Zollamt gefunden? Versuch es noch einmal.'],
  'ride4.watermark.true': ['Darüber sagt es nichts. Den Kuchen hat Rosa nie gebacken.', 'Was hat die Laterne im Zollamt gefunden? Versuch es noch einmal.'],

  'ride4.guests': ['Guten Morgen, ihr zwei! Unsere Fahrgäste haben schlecht geschlafen.'],
  'ride4.guest.clock': ['Ich habe mir von einer KI ein Bild von meiner Bäckerei machen lassen. Wir öffnen um sechs Uhr.', 'Aber die Uhr im Bild zeigt immer zehn nach zehn! Ich habe es zwanzigmal probiert!'],
  'ride4.clock.right': ['Richtig.', 'Sie hat Tausende Uhren aus der Werbung gesehen. Ein echtes Foto von der Bäckerei ginge hier schneller.'],
  'ride4.clock.early': ['Eine KI schläft nie.', 'Denk an die Wand voller Uhren im Requisitenkeller. Versuch es noch einmal.'],
  'ride4.clock.more': ['Nach hundertmal wäre es genauso.', 'Denk an die Wand voller Uhren im Requisitenkeller. Versuch es noch einmal.'],
  'ride4.guest.call': ['Meine Tochter hat mich angerufen. Es war ihre Stimme, ich bin ganz sicher!', 'Sie brauchte Geld, und zwar schnell. Also habe ich es geschickt. Und sie weiß von nichts!'],
  'ride4.call.right': ['Richtig.', 'Das kann jedem passieren. Nächstes Mal: auflegen, die Tochter anrufen und nach dem Geheimwort fragen.'],
  'ride4.call.forgot': ['Sie hat es nicht vergessen. Sie hat nie angerufen.', 'Denk an die Telefonzelle. Versuch es noch einmal.'],
  'ride4.call.ears': ['An den Ohren liegt es nicht. Den Unterschied hätte niemand gehört.', 'Denk an die Telefonzelle. Versuch es noch einmal.'],

  'ride4.pip.eyes': ['Ich habe das Meer gesehen! Auf den Bildern von Rosa. Es ist noch viel größer, als du gesagt hast!', 'Und ich war in einem Film, mit meinen eigenen Augen und meinen eigenen Händen.'],
  'ride4.pip.wish': ['Aber weißt du, was mir aufgefallen ist? Jeder will etwas anderes von mir.', 'Einer will es schnell, einer will es gründlich, und einer will, dass ich etwas verschweige. Was ist denn nun richtig?', 'Ich hätte so gern etwas, das mir den Weg zeigt. Einen Kompass!'],
  'ride4.end': ['Dann ist der nächste Halt genau richtig für dich, Pip: die Stadt.', 'Dort leben viele Menschen zusammen mit vielen KIs. Und jemand muss entscheiden, wie das gehen soll.', 'Du! Geh zur Tür, und steig aus.'],

  'ride5.in': ['Alle einsteigen! Draußen schneit es immer noch, und hier drinnen ist es schön warm.', 'Hör dir das Radio noch einmal an. Das ist das Ende von ihrem Gespräch.'],
  'ride5.heard': ['Hast du es gemerkt? Nur zwei Wörter waren noch Rauschen. Du verstehst fast alles, was die beiden sagen!', 'Die letzten zwei bekommst du am nächsten Halt.', 'Aber zuerst drei von deinen neuen Wörtern, ganz einfach gesagt.'],

  'ride5.theo.bias': ['Und der Bias?'],
  'ride5.bias.right': ['Richtig.', 'Und wie findet man das heraus? Man prüft es mit zwei Menschen, die sich nur in einer Sache unterscheiden.'],
  'ride5.bias.slow': ['Er fragt nicht, wie schnell es ist.', 'Was stimmte nicht mit der Maschine im Arbeitsamt? Versuch es noch einmal.'],
  'ride5.bias.crooked': ['Das könnte man leicht reparieren.', 'Was stimmte nicht mit der Maschine im Arbeitsamt? Versuch es noch einmal.'],

  'ride5.ada.alignment': ['Besser, seit der letzten Runde Alignment.'],
  'ride5.alignment.right': ['Richtig.', 'Und was Menschen wollen, das müssen Menschen erst einmal entscheiden. Im Spiegelladen warst du das.'],
  'ride5.alignment.books': ['Aus mehr Büchern lernt es mehr, aber nicht, wie man sich benimmt.', 'Was hast du im Spiegelladen mit dem Helfer gemacht? Versuch es noch einmal.'],
  'ride5.alignment.line': ['Das sähe sehr ordentlich aus. Aber es würde niemandem helfen.', 'Was hast du im Spiegelladen mit dem Helfer gemacht? Versuch es noch einmal.'],

  'ride5.ada.inference': ['Die Inferenz ist billig.'],
  'ride5.inference.right': ['Richtig.', 'Trainiert wird einmal. Benutzt wird es jeden Tag, millionenfach. Und genau da gehen die Lampen aus.'],
  'ride5.inference.train': ['Das Training kommt vorher. Und billig ist es fast nie.', 'Was haben die Motoren im Kraftwerk gemacht? Versuch es noch einmal.'],
  'ride5.inference.sale': ['Im Laden bekommt man das nicht.', 'Was haben die Motoren im Kraftwerk gemacht? Versuch es noch einmal.'],

  'ride5.guests': ['Und da sind sie noch einmal, unsere zwei Fahrgäste. Sie waren fleißig.'],
  'ride5.guest.fish': ['Ich habe meiner KI von meiner Idee erzählt. Regenschirme für Fische!', 'Sie fand das genial! Jetzt stehen fünfhundert davon in meiner Garage, und niemand will einen.'],
  'ride5.fish.right': ['Richtig.', 'Frag, was dagegen spricht. Dann hörst du sofort, dass Fische schon nass sind.'],
  'ride5.fish.fish': ['Dass Fische nass sind, weiß sie. Sie hat es nur nicht gesagt.', 'Denk an den freundlichen Helfer im Spiegelladen. Versuch es noch einmal.'],
  'ride5.fish.colour': ['An der Farbe liegt es leider nicht.', 'Denk an den freundlichen Helfer im Spiegelladen. Versuch es noch einmal.'],
  'ride5.guest.tennis': ['In meiner Firma liest eine KI die Briefe von Leuten, die bei uns arbeiten wollen.', 'Und sie lädt nur Leute ein, die Tennis spielen! Wir reparieren Heizungen!'],
  'ride5.tennis.right': ['Richtig.', 'Der alte Chef hat Tennis gespielt, und alle, die er eingestellt hat, auch. Genau das hat die KI gelernt.'],
  'ride5.tennis.fan': ['Sie mag gar nichts, nicht einmal Tennis.', 'Denk an den Ruderclub. Versuch es noch einmal.'],
  'ride5.tennis.better': ['Einer Heizung ist das ganz egal.', 'Denk an den Ruderclub. Versuch es noch einmal.'],

  'ride5.pip.compass': ['Eine Stimme, Ohren, Hände, Augen, und jetzt ein Kompass. Ich glaube, ich bin fertig!', 'Als du mich auf dem Hügel gefunden hast, wusste ich nicht einmal, wo unten ist.'],
  'ride5.pip.wish': ['Nur eins würde ich gern noch machen.', 'Die ganze Zeit haben wir anderen geholfen. Ich möchte etwas bauen, das uns gehört, nur dir und mir.'],
  'ride5.end': ['Dann ist der letzte Halt genau richtig für euch beide. Dort ist noch gar nichts. Nur eine grüne Wiese, und es ist Frühling.', 'Was am Ende dort steht, das bestimmst du.', 'Schau, der Schnee schmilzt! Geh zur Tür, und steig aus.'],
} satisfies Record<string, string[]>;
