/**
 * The thread through all chapters: a talk between two experts. At first it is only noise. Every word
 * lights up once the player has been in the room that shows what it means.
 */
export interface ExpertWord {
  word: string;
  /** The same in plain words. */
  plain: string;
  chapter: number;
  /** The room where it is learned. Missing as long as that room has not been built. */
  room?: string;
}
export const WORDS = {
  model: { word: 'model', plain: 'The trained machine itself: all its knobs together.', chapter: 1, room: 'feed' },
  training: { word: 'training', plain: 'Guess the next word, compare, turn the knobs a little. Billions of times.', chapter: 1, room: 'feed' },
  parameters: { word: 'parameters', plain: 'The knobs inside the machine. People also call them weights.', chapter: 1, room: 'feed' },
  loss: { word: 'loss', plain: 'How wrong the guesses are. Training walks downhill, towards less loss.', chapter: 1, room: 'hill' },
  token: { word: 'token', plain: 'One piece of text, often a part of a word. Length and price are counted in tokens.', chapter: 1, room: 'chopper' },
  embedding: { word: 'embedding', plain: 'The place of a word on the map. Close together means used in a similar way.', chapter: 1, room: 'city' },
  attention: { word: 'attention', plain: 'The spotlights: how much each word looks at the other words.', chapter: 1, room: 'spots' },
  window: { word: 'context window', plain: 'The shelf: how much text it can see at the same time.', chapter: 1, room: 'shelf' },
  hallucinate: { word: 'hallucinate', plain: 'To make something up that sounds right.', chapter: 1, room: 'trust' },

  prompt: { word: 'prompt', plain: 'What you write to the AI: your request with everything that belongs to it.', chapter: 2, room: 'gaps' },
  context: { word: 'context', plain: 'What it has to know about your situation, because it cannot know it by itself.', chapter: 2, room: 'background' },
  fewShot: { word: 'few-shot', plain: 'Showing one or more examples in the request, instead of only describing.', chapter: 2, room: 'show' },
  grounding: { word: 'grounding', plain: 'Giving it the real text, so that it answers from there and not from memory.', chapter: 2, room: 'letter' },
  iterate: { word: 'iterate', plain: 'To improve in small steps: look, say what to change, look again.', chapter: 2, room: 'steps' },
  system: { word: 'system prompt', plain: 'A request that stays in front of every chat, often written by the company behind the app. It sets the role and the rules.', chapter: 2, room: 'magic' },

  tools: { word: 'tools', plain: 'Things an AI may use, such as a search, a calendar or a calculator.', chapter: 3 },
  mcp: { word: 'MCP', plain: 'One common plug, so that every tool fits every AI.', chapter: 3 },
  agent: { word: 'agent', plain: 'An AI that works towards a goal by itself, step by step, with tools.', chapter: 3 },
  loop: { word: 'loop', plain: 'Think, act, look at the result, and again.', chapter: 3 },
  injection: { word: 'prompt injection', plain: 'A hidden order in a text that the AI reads for you.', chapter: 3 },
  human: { word: 'human in the loop', plain: 'A person has to say yes before something important happens.', chapter: 3 },
  rag: { word: 'RAG', plain: 'First search for the right pages, then answer with them on the shelf.', chapter: 3 },

  multimodal: { word: 'multimodal', plain: 'It works with pictures and sound too, not only with text.', chapter: 4 },
  diffusion: { word: 'diffusion', plain: 'Making a picture by removing noise, step by step.', chapter: 4 },
  watermark: { word: 'watermark', plain: 'A hidden sign in a picture that says: made by an AI.', chapter: 4 },
  deepfake: { word: 'deepfake', plain: 'A faked picture, voice or film of a real person.', chapter: 4 },

  bias: { word: 'bias', plain: 'Unfairness that it has learned from its texts.', chapter: 5 },
  alignment: { word: 'alignment', plain: 'Training that makes it behave the way people want.', chapter: 5 },
  open: { word: 'open weights', plain: 'Everybody may download the knobs and run the AI at home.', chapter: 5 },
  inference: { word: 'inference', plain: 'Using a trained AI. Every answer needs computers and power.', chapter: 5 },

  evals: { word: 'evals', plain: 'A fixed set of test cases that shows if it got better or worse.', chapter: 6 },
  tuning: { word: 'fine-tuning', plain: 'Training a finished model a little further, with your own examples.', chapter: 6 },
} as const satisfies Record<string, ExpertWord>;
export type WordId = keyof typeof WORDS;
export const WORD_IDS = Object.keys(WORDS) as WordId[];
const about = (id: WordId): ExpertWord => WORDS[id];

export interface TalkLine {
  who: 'ada' | 'theo';
  /** Expert words stand in braces: {id|how it is said here}. */
  text: string;
}
export const TALK: readonly TalkLine[] = [
  { who: 'ada', text: 'Our new {model|model} has seventy billion {parameters|parameters}. The {training|training} took three months, until the {loss|loss} stopped falling.' },
  { who: 'theo', text: 'Is anything new inside?' },
  { who: 'ada', text: 'Only the {attention|attention}. The {embedding|embeddings} are still the old ones.' },
  { who: 'theo', text: 'And how long is the {window|context window}?' },
  { who: 'ada', text: 'Two hundred thousand {token|tokens}. But it still {hallucinate|hallucinates} when the {grounding|grounding} is missing.' },
  { who: 'theo', text: 'Was there enough {context|context}? Did you try a {fewShot|few-shot} {prompt|prompt}?' },
  { who: 'ada', text: 'Yes, with a clear {system|system prompt}, and we {iterate|iterated} for a week.' },
  { who: 'ada', text: 'Now it has {tools|tools} over {mcp|MCP}, and the {agent|agent} works in a {loop|loop}.' },
  { who: 'theo', text: 'What if a web page hides a {injection|prompt injection}?' },
  { who: 'ada', text: 'That is why there is a {human|human in the loop} for every payment.' },
  { who: 'theo', text: 'Is it {multimodal|multimodal}?' },
  { who: 'ada', text: 'Yes. Its pictures come from a {diffusion|diffusion} model, and each one has a {watermark|watermark} against {deepfake|deepfakes}.' },
  { who: 'theo', text: 'And the {bias|bias}?' },
  { who: 'ada', text: 'Better, since the last round of {alignment|alignment}. It has {open|open weights}, so others can check it, and {inference|inference} is cheap.' },
  { who: 'theo', text: 'How do you know that it is good enough?' },
  { who: 'ada', text: '{evals|Evals}. Fifty real cases, every night. First we fix the prompt, then we add {rag|RAG}, and only then comes {tuning|fine-tuning}.' },
];
export interface TalkPart {
  text: string;
  word?: WordId;
}
/** Splits a line into plain text and expert words. */
export function partsOf(line: string): TalkPart[] {
  return line.split(/(\{[^}]+\})/).filter(Boolean).map((p) => {
    const m = /^\{(\w+)\|([^}]+)\}$/.exec(p);
    return m ? { text: m[2]!, word: m[1] as WordId } : { text: p };
  });
}
export const spoken = (line: string): string => partsOf(line).map((p) => p.text).join('');

export const isKnown = (id: WordId, done: readonly string[]): boolean => {
  const { room } = about(id);
  return room !== undefined && done.includes(room);
};
export interface Known {
  known: { word: string; plain: string }[];
  of: number;
}
export const wordsKnown = (done: readonly string[]): Known => ({ known: WORD_IDS.filter((id) => isKnown(id, done)).map((id) => WORDS[id]), of: WORD_IDS.length });

/** What people say when something went wrong, and why it did. */
export const REASONS: readonly { says: string; why: string; try: string; room: string }[] = [
  { says: 'I get a different answer every time.', why: 'It picks by chance among the likely words.', try: 'Ask again and take the best one.', room: 'nextWord' },
  { says: 'It sounds sure, and it is wrong.', why: 'It writes what is likely, not what is true.', try: 'Check what matters somewhere else.', room: 'trust' },
  { says: 'It does not know yesterday\'s news.', why: 'It knows what it has read, and the reading has ended.', try: 'Let it search, or give it the text.', room: 'feed' },
  { says: 'It cannot count the letters in a word.', why: 'It sees pieces, not letters.', try: 'Let it spell the word first.', room: 'chopper' },
  { says: 'It took the wrong meaning of a word.', why: 'No other word nearby decided it.', try: 'Add a word that makes it clear.', room: 'spots' },
  { says: 'It has forgotten what I told it.', why: 'It fell off the shelf, or this is a new chat.', try: 'Say it again.', room: 'shelf' },
  { says: 'It made something that nobody asked for.', why: 'There was a gap in the request, and it guessed.', try: 'Close the gap.', room: 'gaps' },
  { says: 'The text could be from anybody.', why: 'It knows nothing about you and your situation.', try: 'Tell it who it is for, and why.', room: 'background' },
  { says: 'It never looks the way I want.', why: 'You have described it, but not shown it.', try: 'Give it an example.', room: 'show' },
  { says: 'It invented something about my letter.', why: 'It has never seen the letter.', try: 'Put the whole text into the chat.', room: 'letter' },
  { says: 'The long plan is full of mistakes.', why: 'One early mistake, and everything else stands on it.', try: 'Go step by step, and check every step.', room: 'steps' },
  { says: 'I called it an expert, and nothing got better.', why: 'A role changes the tone, not what it knows.', try: 'Add a fact instead.', room: 'magic' },
];
export const reasonsKnown = (done: readonly string[]) => REASONS.filter((r) => done.includes(r.room));
