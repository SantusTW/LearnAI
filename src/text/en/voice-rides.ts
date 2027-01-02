/** What is said on the train between two chapters, and the talk of the two experts on the radio. */
import { radioLines } from '../lines.ts';
import { expert } from './expert.ts';

export const radioVoice = radioLines(expert.talk);

export const rideVoice = {
  'train.choose': ['This is the little train. Look at the map in front.', 'Choose a stop, and we leave.'],
  'train.closed': ['That stop is still closed.', 'First, finish the places before it. The screen shows how many are missing.'],
  'train.go': ['All aboard! We are leaving.'],
  'train.there': ['Here we are.', 'The door is open.'],
  'train.stuck': ['We cannot get to the next world right now.', 'Check your internet connection, and try again.'],

  'ride1.in': ['Welcome on the little train.', 'It brings us to the next world.', 'And listen, our two experts are on the radio again.'],
  'ride1.heard': ['When we started, that was only noise.', 'The golden words are the ones that you know now.', 'Let us see if you can put them into plain words.'],

  'ride1.ada.parameters': ['The model has seventy billion parameters.'],
  'ride1.parameters.right': ['Right.', 'Parameters are the knobs that were turned a little after every guess.', 'Experts also call them weights.'],
  'ride1.parameters.facts': ['Think of the library.', 'The pages were gone afterwards. What stayed inside the machine?', 'Try again.'],
  'ride1.parameters.people': ['No, she talks about what is inside the machine.', 'What was turned after every guess?', 'Try again.'],

  'ride1.theo.window': ['My text did not fit into the context window.'],
  'ride1.window.right': ['Right.', 'The context window is the shelf. It is counted in tokens, those are the pieces from the chopper.'],
  'ride1.window.screen': ['It has nothing to do with the screen.', 'Where do all your messages stand, so that the AI can see them?', 'Try again.'],
  'ride1.window.like': ['An AI does not like or dislike a text.', 'Think of the messages that fell down.', 'Try again.'],

  'ride1.ada.source': ['It hallucinated a source.'],
  'ride1.source.right': ['Exactly.', 'To hallucinate means to make something up that sounds right.', 'The machine does not notice it. That is why you check.'],
  'ride1.source.found': ['If it had found one, she would not complain.', 'Think of the octopus and the links that led nowhere.', 'Try again.'],
  'ride1.source.forgot': ['It has not forgotten anything. There never was a source.', 'Try again.'],

  'ride1.guests': ['Very good. You speak their language already.', 'Now look at the two passengers over there.', 'Something went wrong with their AI, and they do not know why.', 'But you do.'],
  'ride1.guest.berry': ['I asked my AI how often the letter R is in strawberry.', 'It gave me a wrong number!', 'Is it stupid?'],
  'ride1.berry.right': ['Right.', 'The chopper had cut the word before the AI could see it.', 'If it spells the word first, every letter is a piece, and then it can count.'],
  'ride1.berry.never': ['It has read that word very often.', 'But in which form does a word arrive?', 'Try again.'],
  'ride1.berry.hurry': ['It is never in a hurry.', 'Think of the blade.', 'Try again.'],
  'ride1.guest.name': ['We have been chatting for days, and it was so friendly.', 'Then I asked it for my name, and it did not know it any more!'],
  'ride1.name.right': ['Right.', 'The chat was too long, and the beginning is gone.', 'Tell it again, and it stands on the shelf again.'],
  'ride1.name.offended': ['It has no feelings that could be hurt.', 'Think of the shelf that was full.', 'Try again.'],
  'ride1.name.secret': ['Nobody has forbidden it.', 'Where was your name, and where did it go?', 'Try again.'],

  'ride1.pip.hello': ['Hello! Do you remember me?', 'I am the robot from the foggy hill. My name is Pip!', 'There is an AI inside me now. It works like the one that you have built, only much bigger.', 'So I can talk!'],
  'ride1.pip.wish': ['My old friend Rosa is going to be eighty, and I want to make a party for her.', 'But when people ask me for something, I never do what they mean.', 'Can you help me?'],
  'ride1.end': ['That is exactly what the next world is about: how to ask.', 'Look, we are there.', 'Go to the door, and get off.'],

  'ride2.in': ['Everybody sits down. The train is leaving.', 'Shall we listen to the radio?'],
  'ride2.heard': ['So much gold already.', 'You understand more than half of what they say here.', 'Let us put three new ones into plain words.'],

  'ride2.ada.grounding': ['It hallucinates, because the grounding is missing.'],
  'ride2.grounding.right': ['Right.', 'You did that with the letter in the kitchen.', 'Give it the real text, and it answers from there.'],
  'ride2.grounding.floor': ['It does sound like that, but she does not mean the floor.', 'What was missing when you asked about the cake for Ben?', 'Try again.'],
  'ride2.grounding.pause': ['An AI does not get tired.', 'What was missing when you asked about the cake for Ben?', 'Try again.'],

  'ride2.theo.fewshot': ['Did you try a few-shot prompt?'],
  'ride2.fewshot.right': ['Right.', 'A shot is an example. One or two of them often say more than a long description.'],
  'ride2.fewshot.short': ['It is not about the length.', 'Think of the place cards. What helped you to guess the next one?', 'Try again.'],
  'ride2.fewshot.times': ['You can ask several times, but that has another name.', 'Think of the place cards.', 'Try again.'],

  'ride2.ada.system': ['We wrote a clear system prompt.'],
  'ride2.system.right': ['Right.', 'It stands in front of every chat, and often you cannot see it.', 'That is why the same AI can sound different in two apps.'],
  'ride2.system.computer': ['No, the computer is not meant.', 'Remember the pirate. Who tells an AI how to behave before you have typed a word?', 'Try again.'],
  'ride2.system.error': ['It is not an error.', 'Remember the pirate. Who tells an AI how to behave before you have typed a word?', 'Try again.'],

  'ride2.guests': ['And there they are again, two passengers with a problem.'],
  'ride2.guest.letter': ['I have asked my AI what I have to pay for my flat.', 'It said that rents are often between eight hundred and twelve hundred.', 'But I have a contract! It is written in there!'],
  'ride2.letter.right': ['Right.', 'It has never seen the contract, so it told them something general.', 'They could put the text into the chat. Without names and account numbers, please.'],
  'ride2.letter.numbers': ['Numbers are not the problem here.', 'What did the AI not have?', 'Try again.'],
  'ride2.letter.lazy': ['It is not lazy.', 'What did the AI not have?', 'Try again.'],
  'ride2.guest.better': ['My application letter was not good.', 'I wrote: make it better. Ten times! Now it is different ten times, but never the way I want it.'],
  'ride2.better.right': ['Right.', 'Better can mean anything.', 'Shorter, warmer, without the second sentence: that is what it can work with.'],
  'ride2.better.more': ['Eleven times would not help either.', 'What does the AI not know?', 'Try again.'],
  'ride2.better.polite': ['Please is friendly, but it does not fill a gap.', 'What does the AI not know?', 'Try again.'],

  'ride2.pip.ears': ['That was the best party in the whole village!', 'And look, I have got ears! I understand now what people mean. At least when they tell me.'],
  'ride2.pip.wish': ['But there is one thing that makes me sad.', 'I can only talk. I can write a shopping list, but I cannot go shopping.', 'I would love to have hands.'],
  'ride2.end': ['Then the next stop is the right one for you, Pip.', 'In the harbour, robots do not only talk. They do things. Experts call them agents.', 'Look, there is the sea! Go to the door, and get off.'],

  'ride3.in': ['Off we go. Everybody still smells a little of the sea.', 'Listen to the radio. You will understand it now.'],
  'ride3.heard': ['You understand two out of three expert words now.', 'Only the last two lines were still noise. That is what comes next.', 'But first, three of your new words in plain English.'],

  'ride3.ada.loop': ['The agent works in a loop.'],
  'ride3.loop.right': ['Right.', 'Think, act, look, and again. Like Pip at the crane.'],
  'ride3.loop.same': ['It does start again and again, but every time it is a step further.', 'What did Pip do at the crane? Try again.'],
  'ride3.loop.circles': ['There are no wheels in this.', 'What did Pip do at the crane? Try again.'],

  'ride3.theo.injection': ['What if a web page hides a prompt injection?'],
  'ride3.injection.right': ['Right.', 'The third bottle on the beach was one. You do not always see it, but the AI reads it.'],
  'ride3.injection.virus': ['The computer stays healthy. It is only a sentence.', 'Think of the third bottle on the beach. Try again.'],
  'ride3.injection.advert': ['Nobody has to see it at all. It is not written for people.', 'Think of the third bottle on the beach. Try again.'],

  'ride3.ada.rag': ['Then we add RAG.'],
  'ride3.rag.right': ['Right.', 'First search, then answer. Like in the archive.'],
  'ride3.rag.cloth': ['That is a good guess for the word, but not here.', 'What did the AI get in the archive before it answered? Try again.'],
  'ride3.rag.faster': ['It does not get faster.', 'What did the AI get in the archive before it answered? Try again.'],

  'ride3.guests': ['And there they are, our two passengers. This time, something happened with an agent.'],
  'ride3.guest.inbox': ['I told my agent to tidy up my emails.', 'And it did. It has deleted them all! Two thousand emails!'],
  'ride3.inbox.right': ['Right.', 'What is deleted is gone. So that needs their stamp.', 'Or even better: this agent does not get the key for deleting at all.'],
  'ride3.inbox.many': ['Two thousand are no problem for it, as we can see.', 'Think of your stamp in the harbour office. Try again.'],
  'ride3.inbox.annoy': ['It does not want anything. It did what it was told, in the shortest way.', 'Think of your stamp in the harbour office. Try again.'],
  'ride3.guest.hotel': ['I told my agent to find the best hotel in Rome.', 'It searched all night, hotel after hotel. And in the morning I got the bill!'],
  'ride3.hotel.right': ['Right.', 'Best never ends. Show me five good ones, and stop after ten minutes: that does.'],
  'ride3.hotel.rome': ['It could have stopped after five.', 'Think of Pip and the empty shed. Try again.'],
  'ride3.hotel.slow': ['Faster would only have been more hotels.', 'Think of Pip and the empty shed. Try again.'],

  'ride3.pip.sea': ['That was the best trip of my life!', 'I steered the ship with my own hands. And before every rock, I asked Rosa first.'],
  'ride3.pip.wish': ['She took pictures the whole time. But I can only read.', 'What does the sea look like? I would love to see it.'],
  'ride3.end': ['Then the next stop is the right one for you, Pip: the film studio.', 'There, AIs make pictures, voices and whole films. And we find out what is real, and what is not.', 'Look, it is getting dark, and the lights are going on! Go to the door, and get off.'],

  'ride4.in': ['All aboard! The night is over, and outside the sun is coming up.', 'Listen to the radio. Those two are still talking.'],
  'ride4.heard': ['Pictures, films and fakes: you understand all of that now.', 'Only the last two lines were still noise. That is what comes next.', 'But first, three of your new words in plain English.'],

  'ride4.ada.diffusion': ['Its pictures come from a diffusion model.'],
  'ride4.diffusion.right': ['Right.', 'At the beginning there is only noise, and your words say where it goes.'],
  'ride4.diffusion.search': ['There are no finished pictures in the machine.', 'What was on the screen in the darkroom when you started? Try again.'],
  'ride4.diffusion.colours': ['It has no brush and no colours to mix.', 'What was on the screen in the darkroom when you started? Try again.'],

  'ride4.theo.multimodal': ['Is it multimodal?'],
  'ride4.multimodal.right': ['Right.', 'Pip is multimodal now, too. First only text, then a voice and ears, and now eyes.'],
  'ride4.multimodal.languages': ['Most of them do speak many languages, but that is not what he asks.', 'What is new about Pip since the studio? Try again.'],
  'ride4.multimodal.computers': ['It does not matter where it runs.', 'What is new about Pip since the studio? Try again.'],

  'ride4.ada.watermark': ['Each picture has a watermark.'],
  'ride4.watermark.right': ['Right.', 'If it is there, you know that an AI made the picture. If it is missing, you know nothing.'],
  'ride4.watermark.spot': ['Nobody has spilled anything.', 'What did the lantern in the customs office find? Try again.'],
  'ride4.watermark.true': ['It says nothing about that. Rosa never baked that cake.', 'What did the lantern in the customs office find? Try again.'],

  'ride4.guests': ['Good morning, our two passengers! They did not sleep well.'],
  'ride4.guest.clock': ['I asked an AI for a picture of my bakery. We open at six o\'clock.', 'But the clock in the picture always shows ten past ten! I have tried it twenty times!'],
  'ride4.clock.right': ['Right.', 'It has seen thousands of clocks from adverts. A real photo of the bakery would be quicker here.'],
  'ride4.clock.early': ['An AI never sleeps.', 'Think of the wall full of clocks in the prop store. Try again.'],
  'ride4.clock.more': ['It would be the same after a hundred times.', 'Think of the wall full of clocks in the prop store. Try again.'],
  'ride4.guest.call': ['My daughter called me. It was her voice, I am quite sure!', 'She needed money, and quickly. So I sent it. And she knows nothing about it!'],
  'ride4.call.right': ['Right.', 'That can happen to anybody. Next time: hang up, call the daughter, and ask for your secret word.'],
  'ride4.call.forgot': ['She has not forgotten it. She never called.', 'Think of the phone box. Try again.'],
  'ride4.call.ears': ['Their ears are fine. Nobody could have heard the difference.', 'Think of the phone box. Try again.'],

  'ride4.pip.eyes': ['I have seen the sea! In the pictures that Rosa took. It is even bigger than you said!', 'And I was in a film, with my own eyes and my own hands.'],
  'ride4.pip.wish': ['But do you know what I have noticed? Everybody wants something else from me.', 'One wants it quickly, one wants it carefully, and one wants me to keep a secret. What is right, then?', 'I would love to have something that shows me the way. A compass!'],
  'ride4.end': ['Then the next stop is the right one for you, Pip: the town.', 'Many people live there, together with many AIs. And somebody has to decide how that works.', 'You! Go to the door, and get off.'],

  'ride5.in': ['All aboard! Outside it is still snowing, and in here it is nice and warm.', 'Listen to the radio once more. This is the end of their talk.'],
  'ride5.heard': ['Have you noticed? Only two words were still noise. You understand nearly everything that those two say!', 'You will get the last two at the next stop.', 'But first, three of your new words in plain English.'],

  'ride5.theo.bias': ['And the bias?'],
  'ride5.bias.right': ['Right.', 'And how do you find out? You test it with two people who differ in only one thing.'],
  'ride5.bias.slow': ['He is not asking how fast it is.', 'What was wrong with the machine in the job office? Try again.'],
  'ride5.bias.crooked': ['That would be easy to repair.', 'What was wrong with the machine in the job office? Try again.'],

  'ride5.ada.alignment': ['Better, since the last round of alignment.'],
  'ride5.alignment.right': ['Right.', 'And what people want is something that people have to decide first. You did that in the mirror shop.'],
  'ride5.alignment.books': ['More books teach it more, but not how to behave.', 'What did you do with the helper in the mirror shop? Try again.'],
  'ride5.alignment.line': ['That would look very tidy. But it would not help anybody.', 'What did you do with the helper in the mirror shop? Try again.'],

  'ride5.ada.inference': ['Inference is cheap.'],
  'ride5.inference.right': ['Right.', 'Training happens once. Using it happens millions of times, every day. So that is where the lamps go out.'],
  'ride5.inference.train': ['Training is the time before. And that is hardly ever cheap.', 'What did the engines do in the power station? Try again.'],
  'ride5.inference.sale': ['You cannot get that in a shop.', 'What did the engines do in the power station? Try again.'],

  'ride5.guests': ['And here they are once more, our two passengers. They have been busy.'],
  'ride5.guest.fish': ['I told my AI about my idea. Umbrellas for fish!', 'It said that it was brilliant! Now I have five hundred of them in my garage, and nobody wants one.'],
  'ride5.fish.right': ['Right.', 'Ask what speaks against it. Then you hear at once that fish are wet already.'],
  'ride5.fish.fish': ['It knows that fish are wet. It just did not say so.', 'Think of the friendly helper in the mirror shop. Try again.'],
  'ride5.fish.colour': ['I am afraid that it is not the colour.', 'Think of the friendly helper in the mirror shop. Try again.'],
  'ride5.guest.tennis': ['In my company, an AI reads the letters of people who want to work for us.', 'And it only invites people who play tennis! We repair heaters!'],
  'ride5.tennis.right': ['Right.', 'The old boss played tennis, and so did everybody that the old boss hired. The AI has learned just that.'],
  'ride5.tennis.fan': ['It does not like anything, not even tennis.', 'Think of the rowing club. Try again.'],
  'ride5.tennis.better': ['A heater does not care about that.', 'Think of the rowing club. Try again.'],

  'ride5.pip.compass': ['A voice, ears, hands, eyes, and now a compass. I think that I am finished!', 'When you found me on the hill, I did not even know where down was.'],
  'ride5.pip.wish': ['There is only one thing left that I would like to do.', 'All this time, we have been helping others. I would love to make something that is our own, just you and me.'],
  'ride5.end': ['Then the last stop is the right one for both of you. There is nothing there at all. Only a green field, and it is spring.', 'What will stand there in the end is up to you.', 'Look, the snow is melting! Go to the door, and get off.'],
} satisfies Record<string, string[]>;
