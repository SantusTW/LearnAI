/** What stands on the signs in the train between two chapters. */
import type { Question } from '../../parts/quiz.ts';

export const rides = {
  name: 'The little train',
  listen: 'Listen to the radio. The golden words are the ones you know.',
  translate: 'What does that mean in plain words?',
  guests: 'Something went wrong with their AI. Find the reason.',
  pip: 'Pip wants to tell you something.',
  out: (name: string) => `Go to the door and get off: ${name}.`,
  door: (name: string) => `get off: ${name}`,
  on: 'get on the train',
  /** What stands on the map at the front of the train. */
  choose: 'Where do you want to go? Choose a stop on the map.',
  ask: 'Where do you want to go?',
  next: (name: string) => `Next stop: ${name}`,
  to: (name: string) => `ride to: ${name}`,
  /** After the number of the stop. */
  here: 'here',
  exit: 'way out',
  closed: (name: string, done: number, of: number) => `closed: first finish “${name}” (${done} of ${of})`,
  stuck: 'No connection to the next world. The train stays here.',
  /** Only for those who work on the game. */
  whole: 'Whole ride (testing)',
  radio: 'listen to the radio again',
  board: 'The expert talk',
  count: (n: number, of: number) => `You understand ${n} of ${of} expert words`,
  who: { ada: 'Ada', theo: 'Theo' },
  /** Which lines of the talk can be heard on which ride. */
  1: {
    lines: [1, 6],
    questions: [
      { ask: 'ride1.ada.parameters', text: 'Ada: “The model has seventy billion parameters.”', answers: [
        { text: 'It knows seventy billion facts', reply: 'ride1.parameters.facts' },
        { text: 'It has seventy billion knobs inside', reply: 'ride1.parameters.right', right: true },
        { text: 'Seventy billion people use it', reply: 'ride1.parameters.people' }] },
      { ask: 'ride1.theo.window', text: 'Theo: “My text did not fit into the context window.”', answers: [
        { text: 'The text was too long for the shelf', reply: 'ride1.window.right', right: true },
        { text: 'The screen was too small for it', reply: 'ride1.window.screen' },
        { text: 'The AI did not like the text', reply: 'ride1.window.like' }] },
      { ask: 'ride1.ada.source', text: 'Ada: “It hallucinated a source.”', answers: [
        { text: 'It found a source on the internet', reply: 'ride1.source.found' },
        { text: 'It forgot where it had read it', reply: 'ride1.source.forgot' },
        { text: 'It made up a source that sounds right', reply: 'ride1.source.right', right: true }] },
    ] as Question[],
    guests: [
      { ask: 'ride1.guest.berry', text: '“It cannot even count letters!” Why did that go wrong?', answers: [
        { text: 'It sees pieces, not letters', reply: 'ride1.berry.right', right: true },
        { text: 'It has never read the word', reply: 'ride1.berry.never' },
        { text: 'It was in a hurry', reply: 'ride1.berry.hurry' }] },
      { ask: 'ride1.guest.name', text: '“It has forgotten my name!” Why did that go wrong?', answers: [
        { text: 'It was offended', reply: 'ride1.name.offended' },
        { text: 'The name fell off the shelf', reply: 'ride1.name.right', right: true },
        { text: 'It must not say names', reply: 'ride1.name.secret' }] },
    ] as Question[],
  },
  2: {
    lines: [4, 9],
    questions: [
      { ask: 'ride2.ada.grounding', text: 'Ada: “It hallucinates, because the grounding is missing.”', answers: [
        { text: 'The computer does not stand firmly', reply: 'ride2.grounding.floor' },
        { text: 'It did not get the real text to answer from', reply: 'ride2.grounding.right', right: true },
        { text: 'It has worked too long without a break', reply: 'ride2.grounding.pause' }] },
      { ask: 'ride2.theo.fewshot', text: 'Theo: “Did you try a few-shot prompt?”', answers: [
        { text: 'A request with a few examples in it', reply: 'ride2.fewshot.right', right: true },
        { text: 'A request with only a few words', reply: 'ride2.fewshot.short' },
        { text: 'Asking the same thing a few times', reply: 'ride2.fewshot.times' }] },
      { ask: 'ride2.ada.system', text: 'Ada: “We wrote a clear system prompt.”', answers: [
        { text: 'An error message of the computer', reply: 'ride2.system.error' },
        { text: 'The start button of the computer', reply: 'ride2.system.computer' },
        { text: 'Rules that stand in front of every chat', reply: 'ride2.system.right', right: true }] },
    ] as Question[],
    guests: [
      { ask: 'ride2.guest.letter', text: '“It knows nothing about my contract!” Why did that go wrong?', answers: [
        { text: 'It is bad with numbers', reply: 'ride2.letter.numbers' },
        { text: 'It has never seen the contract', reply: 'ride2.letter.right', right: true },
        { text: 'It was too lazy to look', reply: 'ride2.letter.lazy' }] },
      { ask: 'ride2.guest.better', text: '“Make it better. Ten times!” Why did that go wrong?', answers: [
        { text: 'It was not told what better means', reply: 'ride2.better.right', right: true },
        { text: 'Ten times is not enough', reply: 'ride2.better.more' },
        { text: 'The word “please” was missing', reply: 'ride2.better.polite' }] },
    ] as Question[],
  },
  3: {
    lines: [8, 12],
    questions: [
      { ask: 'ride3.ada.loop', text: 'Ada: “The agent works in a loop.”', answers: [
        { text: 'It says the same thing again and again', reply: 'ride3.loop.same' },
        { text: 'It thinks, acts and looks, until the goal is reached', reply: 'ride3.loop.right', right: true },
        { text: 'It drives in circles', reply: 'ride3.loop.circles' }] },
      { ask: 'ride3.theo.injection', text: 'Theo: “What if a web page hides a prompt injection?”', answers: [
        { text: 'A virus that breaks the computer', reply: 'ride3.injection.virus' },
        { text: 'An advert that nobody wants to see', reply: 'ride3.injection.advert' },
        { text: 'An order for the AI, hidden in the text', reply: 'ride3.injection.right', right: true }] },
      { ask: 'ride3.ada.rag', text: 'Ada: “Then we add RAG.”', answers: [
        { text: 'It looks up the right pages before it answers', reply: 'ride3.rag.right', right: true },
        { text: 'It gets an old cloth for cleaning', reply: 'ride3.rag.cloth' },
        { text: 'It gets a faster computer', reply: 'ride3.rag.faster' }] },
    ] as Question[],
    guests: [
      { ask: 'ride3.guest.inbox', text: '“It has deleted all my emails!” Why did that go wrong?', answers: [
        { text: 'There were too many emails for it', reply: 'ride3.inbox.many' },
        { text: 'It could delete, and nobody had to say yes', reply: 'ride3.inbox.right', right: true },
        { text: 'It wanted to annoy them', reply: 'ride3.inbox.annoy' }] },
      { ask: 'ride3.guest.hotel', text: '“It searched all night, and I got the bill!” Why did that go wrong?', answers: [
        { text: 'It had no end and no limit', reply: 'ride3.hotel.right', right: true },
        { text: 'There are too many hotels in Rome', reply: 'ride3.hotel.rome' },
        { text: 'It was too slow', reply: 'ride3.hotel.slow' }] },
    ] as Question[],
  },
  4: {
    lines: [11, 14],
    questions: [
      { ask: 'ride4.ada.diffusion', text: 'Ada: “Its pictures come from a diffusion model.”', answers: [
        { text: 'It removes noise until a picture appears', reply: 'ride4.diffusion.right', right: true },
        { text: 'It searches through a big photo album', reply: 'ride4.diffusion.search' },
        { text: 'It mixes colours like a painter', reply: 'ride4.diffusion.colours' }] },
      { ask: 'ride4.theo.multimodal', text: 'Theo: “Is it multimodal?”', answers: [
        { text: 'Does it speak many languages?', reply: 'ride4.multimodal.languages' },
        { text: 'Does it run on many computers?', reply: 'ride4.multimodal.computers' },
        { text: 'Does it work with pictures and sound too?', reply: 'ride4.multimodal.right', right: true }] },
      { ask: 'ride4.ada.watermark', text: 'Ada: “Each picture has a watermark.”', answers: [
        { text: 'Proof that the picture is true', reply: 'ride4.watermark.true' },
        { text: 'A hidden sign: made by an AI', reply: 'ride4.watermark.right', right: true },
        { text: 'A spot from a glass of water', reply: 'ride4.watermark.spot' }] },
    ] as Question[],
    guests: [
      { ask: 'ride4.guest.clock', text: '“The clock always shows ten past ten!” Why did that go wrong?', answers: [
        { text: 'Six o\'clock is too early for it', reply: 'ride4.clock.early' },
        { text: 'Twenty times is not enough', reply: 'ride4.clock.more' },
        { text: 'It paints what it has seen most often', reply: 'ride4.clock.right', right: true }] },
      { ask: 'ride4.guest.call', text: '“It was her voice!” Why did that go wrong?', answers: [
        { text: 'A voice proves nothing, and nobody called back', reply: 'ride4.call.right', right: true },
        { text: 'The daughter has forgotten it', reply: 'ride4.call.forgot' },
        { text: 'Their ears are not good enough', reply: 'ride4.call.ears' }] },
    ] as Question[],
  },
  5: {
    lines: [13, 16],
    questions: [
      { ask: 'ride5.theo.bias', text: 'Theo: “And the bias?”', answers: [
        { text: 'Does it take too long to answer?', reply: 'ride5.bias.slow' },
        { text: 'Is it unfair to some people?', reply: 'ride5.bias.right', right: true },
        { text: 'Does the computer stand crooked?', reply: 'ride5.bias.crooked' }] },
      { ask: 'ride5.ada.alignment', text: 'Ada: “Better, since the last round of alignment.”', answers: [
        { text: 'It has learned to behave the way people want', reply: 'ride5.alignment.right', right: true },
        { text: 'It has read a lot more books', reply: 'ride5.alignment.books' },
        { text: 'The computers now stand in a straight line', reply: 'ride5.alignment.line' }] },
      { ask: 'ride5.ada.inference', text: 'Ada: “Inference is cheap.”', answers: [
        { text: 'It was cheap to train', reply: 'ride5.inference.train' },
        { text: 'It was bought in a sale', reply: 'ride5.inference.sale' },
        { text: 'It does not cost much to use it', reply: 'ride5.inference.right', right: true }] },
    ] as Question[],
    guests: [
      { ask: 'ride5.guest.fish', text: '“It called my idea brilliant!” Why did that go wrong?', answers: [
        { text: 'It says what people like to hear', reply: 'ride5.fish.right', right: true },
        { text: 'It knows nothing about fish', reply: 'ride5.fish.fish' },
        { text: 'The umbrellas had the wrong colour', reply: 'ride5.fish.colour' }] },
      { ask: 'ride5.guest.tennis', text: '“It only invites people who play tennis!” Why did that go wrong?', answers: [
        { text: 'It is a fan of tennis', reply: 'ride5.tennis.fan' },
        { text: 'People who play tennis work better', reply: 'ride5.tennis.better' },
        { text: 'It has learned from old decisions', reply: 'ride5.tennis.right', right: true }] },
    ] as Question[],
  },
};
