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

- **Getting on and off.** The train stands at every station, with its door open. In chapter 1 it comes
  when the Know-It-All is beaten. Whoever gets off stands on the platform, without a start screen in between.
- **The line map** hangs at the front of the train: six stops. The train goes back at any time, and on as
  soon as every place of the chapter is finished. A closed stop says what is missing. The start screen
  shows the same six stops, but only to see how far you are.
- **The whole ride** comes once after every chapter. Inside: the radio with the expert talk, three sentences
  to put into plain words, two passengers with a broken AI, and Pip with the new part. Three minutes, then
  the train stops in the next world. Every other ride is short, without questions.
- **In the tunnel**, the next world is built around the wagon. The page stays the same, and so do the sound
  and the captured mouse (`src/begin.ts`).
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

After chapter 1 a player understands 9 of these 32 words, after chapter 2 it is 15, after chapter 3 it is 22, then 26 and 30, and at the end all 32.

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

### 4. Pictures, voices and fakes: the film studio, you investigate (done)

Everything about it, and what is real in it, is in [chapter-4.md](chapter-4.md).

*A picture is no proof any more. Ask where it comes from.* It is night, and a picture in the newspaper shows
Rosa as a thief. Every place is a case.

| Place | You | Expert words |
|---|---|---|
| The darkroom | watch a picture come out of the noise, painted by a real small picture AI | diffusion |
| The prop store | order a clock that shows six, and always get ten past ten | |
| The camera | see a photo the way an AI sees it: in tiles | multimodal |
| The sound booth | find out that the voice that has guided you since chapter 1 comes from a computer | |
| The evidence room | learn that staring at pictures does not help, but looking for the source does | deepfake |
| The customs | check what a hidden seal proves, and what not | watermark |
| The phone box | pick up when somebody calls who sounds like Pip, and agree on a secret word | |
| The Copycat | find four fakes with four tools, and keep an eye on them | |

Comes back: pictures are pieces too (1), it learns what it reads (1), check what matters (1).

### 5. AI and us: the town, you decide (done)

Everything about it, and what is real in it, is in [chapter-5.md](chapter-5.md).

*AI does not decide how we live with it. People do.* With every place the year moves on, and the town changes.

| Place | You | Expert words |
|---|---|---|
| The glass letterbox | black out what an AI does not need to know | |
| The job office | train a helper on old decisions, and it repeats the old unfairness | bias |
| The mirror shop | reward a helper for pleasant answers, until it only flatters | alignment |
| The power station | pick the right engine for each job, and watch the lights | inference |
| The bakery | take a job apart into tasks, and see which ones change | |
| The library | compare an AI on your own shelf with one behind a counter | open weights |
| The court | find out who answers for a mistake | |
| The town meeting | find ideas that two thirds vote for, and that leave nobody out | |

Comes back: it learns from what it reads (1), the knobs follow what is rewarded (1), permissions (3).

### 6. Your own project: the open field, you build (done)

Everything about it, and what is real in it, is in [chapter-6.md](chapter-6.md).

*Small, tested, useful.* Nothing is there until you build it. Your project gets a name, and your house grows with it.

| Place | You | Expert words |
|---|---|---|
| The kites | let the unsuitable ideas go, and keep one | |
| The tool shed | choose between no AI, a chat, a saved assistant and an agent | |
| The foundation | build an instruction out of six blocks, without the hollow ones | |
| The test track | write down first what a good answer is, and then count | evals |
| The repair shop | find the reason for each mistake, and change one thing at a time | fine-tuning |
| The open doors | show it to three people first, and say honestly that it is an AI | |
| Your own desk | write one for your real life, and take it with you | |
| **The table** | sit down with Ada and Theo, and explain to the others what they say | all |

Comes back: everything. The things with which you explain at the table are those of chapters 1 to 4.

## "Why did that go wrong?"

The list grows with the chapters, up to thirty reasons. Each one has been *experienced* in a room, not only read. These are from the first three chapters:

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
