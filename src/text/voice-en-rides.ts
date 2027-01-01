/** What is said on the train between two chapters, and the talk of the two experts on the radio. */
import { spoken, TALK } from '../data/expert-words.ts';

const sentences = (s: string): string[] => s.match(/[^.?!]+[.?!]+/g)!.map((x) => x.trim());

/** radio.1 is the first line of the talk, and so on. */
export const radioVoice = Object.fromEntries(TALK.map((l, i) => [`radio.${i + 1}`, sentences(spoken(l.text))])) as Record<`radio.${number}`, string[]>;

export const rideVoice = {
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
  'ride2.end': ['Then the next stop is the right one for you, Pip.', 'In the harbour, robots do not only talk. They do things. Experts call them agents.', 'But the harbour is still being built.', 'You have come as far as the rails go. Thank you for travelling with us!'],
} satisfies Record<string, string[]>;
