# The journey: one thread through all six chapters

**The goal.** Somebody who knows nothing about AI plays this instead of reading a book. At the end they
can use AI, they know how it works, they can tell *why* something works or goes wrong, and they can
sit at a table with AI experts and follow the talk.

## The thread

**You hear two experts talk on the radio, and understand nothing. At the end you sit at their table.**

Everything exists in English and German, as text and as speech. A new chapter is only finished when both
languages are (see "Two languages, always" in the [README](../README.md)).

Three things run through every chapter, and they belong together:

1. **The expert talk.** The same conversation comes back after every chapter. Words you have not met
   yet are only noise. Words you have learned light up. So you can *see* how much more you understand:
   "9 of 32 expert words".
2. **Pip.** The little robot from the Foggy hill travels with you. Every chapter gives Pip one new part,
   in the order in which real AI systems are built. At the end of each chapter, Pip lacks something,
   and that is the reason for the next one.
3. **"Why did that go wrong?"** In every train ride, passengers tell you what went wrong with their AI.
   You find the reason, with everything you have learned so far. Old knowledge comes back, so it stays.

| Chapter | Pip gets | and then says |
|---|---|---|
| 1 How AI works | a voice: the AI you have built | "I can talk! But I do not know what you want." |
| 2 How to ask | ears | "Now I understand you. But I can only talk. I have no hands." |
| 3 Agents | hands | "I can do things now. But I cannot see what I am doing." |
| 4 Pictures, voices and fakes | eyes | "I can see, talk and act. But *should* I do everything I can?" |
| 5 AI and us | a compass | "I am ready. What do we build?" |
| 6 Your own project | a place in your own project | "Come, they are waiting for us at the table." |

## From chapter to chapter: the train

- **The ride.** At the end of a chapter the little train comes. Inside: the radio with the expert talk,
  three sentences to put into plain words, two passengers with a broken AI, and Pip with the new part.
  Three minutes, then the train stops in the next world.
- **The line map.** The start screen shows the six stops. Every finished chapter can be entered
  directly, in any order. Nobody has to play from the beginning to get to what they need today.
- **The notebook** (Esc) keeps everything: one card per room, the expert words with their plain meaning,
  and the list "Why did that go wrong?". After the game it is a book you wrote yourself.

## The expert talk

The talk as it is in the game (`src/text/en/expert.ts`, `src/text/de/expert.ts`). Each word lights up once its room is done;
the number is the chapter.

> **Ada:** Our new *model* (1) has seventy billion *parameters* (1). The *training* (1) took three months, until the *loss* (1) stopped falling.
> **Theo:** Is anything new inside?
> **Ada:** Only the *attention* (1). The *embeddings* (1) are still the old ones.
> **Theo:** And how long is the *context window* (1)?
> **Ada:** Two hundred thousand *tokens* (1). But it still *hallucinates* (1) when the *grounding* (2) is missing.
> **Theo:** Was there enough *context* (2)? Did you try a *few-shot* (2) *prompt* (2)?
> **Ada:** Yes, with a clear *system prompt* (2), and we *iterated* (2) for a week.
> **Ada:** Now it has *tools* (3) over *MCP* (3), and the *agent* (3) works in a *loop* (3).
> **Theo:** What if a web page hides a *prompt injection* (3)?
> **Ada:** That is why there is a *human in the loop* (3) for every payment.
> **Theo:** Is it *multimodal* (4)?
> **Ada:** Yes. Its pictures come from a *diffusion* (4) model, and each one has a *watermark* (4) against *deepfakes* (4).
> **Theo:** And the *bias* (5)?
> **Ada:** Better, since the last round of *alignment* (5). It has *open weights* (5), so others can check it, and *inference* (5) is cheap.
> **Theo:** How do you know that it is good enough?
> **Ada:** *Evals* (6). Fifty real cases, every night. First we fix the prompt, then we add *RAG* (3), and only then comes *fine-tuning* (6).

After chapter 1 a player understands 9 of these 32 words, after chapter 2 it is 15, and after chapter 3 it is 22.

## The six chapters

### 1. How AI works: the machine, you explore (done)

Next word, Feed it, Foggy hill, The chopper, Word city, Spotlights, The short shelf, Trust or check?,
Build your AI, The Know-It-All.
**Expert words:** model, token, training, parameters, loss, embedding, attention, context window, hallucination.

### 2. How to ask: the village, you prepare a party (done)

*An AI cannot read your mind. What you leave out, it guesses.* Grandma Rosa turns 80. For thirty years she
drove the little train. Pip walks ahead and shows the way, but every place can be entered at any time. With
every finished place the party on the square grows, and the afternoon turns into evening. All answers on the
boards were recorded from a real AI, word for word, once in English and once in German.

| Place | You | Expert words |
|---|---|---|
| The gaps (carpenter) | let Pip build a table and close the gaps in your request | prompt |
| Background (post office) | add what only you know to an invitation | context |
| Show it (painter) | are the AI yourself, first without and then with an example | few-shot |
| Bring the letter (kitchen) | ask about an allergy without and with the letter | grounding |
| Step by step (square) | see Pip's tower of guesses fall, check every block, and say exactly what to change | iterating |
| Magic words (market) | weigh famous tricks against one missing fact | system prompt |
| Your own request (your desk) | write one for your real life | |
| The Wish-Twister (stage) | win against a genie that fulfils every wish in the silliest way | |

### 3. Agents: the harbour, you command (done)

Everything about it, and what is real in it, is in [chapter-3.md](chapter-3.md).

*An agent is an AI that may do things, again and again, until the goal is reached. You set the goal, the
tools and the limits.* You give orders and watch, and time can be turned back. Rosa wants to go out to sea.
With every finished place the steamer is more ready, and the morning goes from the first light to noon.

| Place | You | Expert words |
|---|---|---|
| The lighthouse | give the AI a telescope, and are the program that looks through it | tools |
| The crane | press think, act, look yourself, then let it run alone | agent, loop |
| The coal boats | let boats be loaded without an end, and they sink | |
| The workshop | connect five tools to three robots, first with fifteen cables, then with one plug | MCP |
| The archive | choose the page that the AI answers from, and see where the ship goes | RAG |
| The beach | let Pip read a letter with secret orders, and take away what makes it dangerous | prompt injection |
| The harbour office | decide what Pip may do alone, and what needs your stamp | human in the loop |
| The Nonstop | fix the order of a machine that never stops, and turn back time whenever it goes wrong | |

Comes back from before: whoever leaves something out gets what nobody wanted (2), and the search in the
archive works with a map of meanings (1).

### 4. Pictures, voices and fakes: the film studio, you investigate

*A picture is no proof any more. Ask where it comes from.* Every place is a case in your detective's notebook.

| Place | You | Expert words |
|---|---|---|
| Out of the fog (darkroom) | turn noise into a picture, step by step; a real small model does it | diffusion |
| What the words pull (prop store) | find out why hands, writing and numbers go wrong | |
| Pip's eyes (camera) | see a photo the way an AI sees it: in tiles | multimodal, patches |
| The borrowed voice (sound booth) | find out that the voice that has guided you since chapter 1 is an AI voice | voice cloning |
| Real or fake? (evidence room) | learn that staring at pictures does not help, but looking for the source does | deepfake |
| The seal (customs) | check what a watermark proves, and what not | watermark, provenance |
| The call (phone box) | save grandma from a caller who sounds like Pip | |
| The Copycat | tell two identical Pips apart; only the secret word from the phone box helps | |

Comes back: pictures are pieces too (1), words pull towards their place on the map (1), check what matters (1).

### 5. AI and us: the town, you decide

*AI does not decide how we live with it. People do.* Every decision changes the town, and the seasons pass.

| Place | You | Expert words |
|---|---|---|
| The glass letterbox (post) | sort what may go into a chat, and what never | data protection |
| The old files (job office) | train a helper on old decisions, and it repeats the old unfairness | bias |
| The yes-sayer (mirror shop) | praise a robot for pleasant answers, until it only flatters | RLHF, alignment, sycophancy |
| The power station | pick the right size of AI for each job, and watch the lights | inference |
| Jobs and tasks (workshop street) | take a job apart into tasks, and see which ones change | |
| Open or locked? (library) | compare an AI on your own shelf with one behind a counter | open weights |
| Who is liable? (court) | find out who answers for a mistake | guardrails, regulation |
| The town meeting | vote on questions that have more than one good answer | |

Comes back: it learns from what it reads (1), the knobs follow what is rewarded (1), permissions (3).

### 6. Your own project: empty land, you create

*Small, tested, useful.* Nothing is there until you build it, with your own AI next to the game.

| Place | You | Expert words |
|---|---|---|
| Is this a job for AI? (first stone) | bring three ideas from your life and keep the best one | use case |
| Which tool? (tool shed) | choose between a chat, a saved assistant, an agent, or no AI at all | |
| The instruction (foundation) | turn your request from chapter 2 into a lasting one | system prompt |
| Ten test cases (test track) | write down first what a good answer is | evals |
| Why did that go wrong? (repair shop) | find the reason for each mistake, and change one thing at a time | iterating, fine-tuning, RAG |
| Open the doors (market) | share it, and say honestly where AI is in it | |
| **The table** | sit down with Ada and Theo, understand every word, and answer them | all |

## "Why did that go wrong?"

The list grows with the chapters. Each reason has been *experienced* in a room, not only read.

| What people say | The reason | Where |
|---|---|---|
| "It cannot count the letters in a word." | It sees pieces, not letters. | The chopper |
| "It has forgotten what I told it." | The shelf is full, or you have opened a new chat. | The short shelf |
| "It sounds sure, and it is wrong." | It writes what is likely, not what is true. | Next word |
| "It does not know yesterday's news." | It only knows what it has read, and the reading has ended. | Feed it |
| "It took the wrong meaning of a word." | There was nothing around the word to decide it. | Spotlights |
| "I get a different answer every time." | It rolls dice between likely words. | Next word |
| "The text is boring, like from anybody." | It knows nothing about you. | Background |
| "It made something nobody asked for." | There was a gap, and it guessed. | The gaps |
| "It never looks the way I want." | You described it instead of showing it. | Show it |
| "It invented something about my contract." | It never saw the contract. | Bring the letter |
| "The long plan is full of mistakes." | One early mistake, and everything stands on it. | Step by step |
| "It says that it cannot open my calendar." | Nobody has given it that tool. | The lighthouse |
| "It says 'done', but it does not work." | It has never looked at the result. | The crane |
| "My agent never gets finished." | It does not know when to stop. | The coal boats |
| "It knows our papers, and is still wrong." | It has found the wrong page, or an old one. | The archive |
| "My assistant suddenly does strange things." | An order was hidden in a text that it has read. | The beach |
| "It deleted something I still needed." | It had the key, and nobody had to say yes. | The harbour office |
