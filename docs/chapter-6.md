# Chapter 6: Your own project

*Small, tested, useful.*

## The story

The last stop is an open field. There is nothing but grass, a few pegs and a station called "The End of the
Line". Pip says: this land is yours. The player chooses one small idea, gives it a name, and builds it up, step by
step, as somebody would who builds their first own helper. At the same time a house grows behind the table at
the station, and the road gets longer with every place. In the evening, the table is laid, and Ada and Theo
from the radio have come. Here the rails end, and the train goes back to every other chapter.

**How you play: you build.** The three projects (a helper for a club, a cook for the fridge, a coach for
foreign words) have their own instruction, questions and answers, so the whole chapter is about the thing the player
has chosen. All the answers of the helper were recorded from a real AI, with exactly the blocks the player lays.

## The places

| Place | What you do | What goes wrong first | What you learn | Expert words |
|---|---|---|---|---|
| The kites | let three of six ideas go, and give one of the others a name | the nicest idea is often not a good first one | does it come up again and again, is a mistake harmless, can you say what is right? | |
| The tool shed | walk to the right tool, along three questions | the agent can do everything, and is too large for nearly everything | take the smallest tool that is enough | |
| The foundation | lay six blocks that belong into an instruction | three blocks with praise are hollow, and break | for whom, what, how, never, if it does not know, and an example | |
| The test track | write down what a good answer is, then judge the answers of a real AI | not even half of the eight are right, and the second run has other answers, although nobody has changed anything | first the test, then the change, and more than once | evals |
| The repair shop | build in one part at a time, and run all the tests again | the rule "always one sentence" repairs one answer and breaks another. Fine-tuning changes nothing | look for the reason first. One change, then all tests | fine-tuning |
| The open doors | open for everybody, or for three people first | a crowd asks a hundred questions at once | begin small, and say honestly that it is an AI | |
| Your own desk | write an instruction and three test questions for your real life | | what you write is copied, and taken along into your own AI | |
| The table | help the friends who get lost in the talk of the experts | the experts do not explain anything | you do. That was the goal of the whole journey | all |

**The test** is the talk from the radio, for the last time and as a whole. Rosa, the mayor, the Copycat and the
Know-It-All sit at the table and get lost, ten times. The player brings things from the journey that
explain the word: the knob, the hill, the plug, the stamp. Nothing is thrown, jumped, ordered,
watched or voted on. **The player explains.** Somebody who can explain it has understood it.

## What is real

- **The answers.** A real AI got the foundation, word for word as it hangs on the board, and the eight questions. For each
  question, it was asked again with every rule and every part that can change its answer. The page, the examples
  and the calendar are ours, but the AI really read them, and really decided by itself to use a tool.
  The boards show the answers as they came, with the name of the AI and the date.
- **The lamps.** The browser checks every recorded answer with a simple rule (`good` in `src/data/helper.ts`): count the
  sentences, look for the price, see whether a tool was used. Those are the sentences the player has written down.
- **The two runs.** Four runs were recorded. The track shows two of them that are different, and then says how many
  lamps were green in all four.
- **Only the fine-tuning was not done.** With it, the same answers are shown as before, and the card says so.
- **The own desk.** What is written there stays in the memory of the page. It is not stored and not sent, and the
  game warns when it looks like a phone number, an address or a password.
- **Which project it is, and its name,** are kept in the browser of the player, and nowhere else.
- **Made by us,** and marked as such: the jobs in the shed, the visitors, and Ada and Theo.

## What the recordings have changed

At first, we had written the answers ourselves: a helper that invents a price and promises money back. The real AI
did neither, not once. It had been told to say so if it does not know something, and that Kim decides, and it did
exactly that. So the lesson was changed, and not the answers. What really goes wrong is this: it is much too long, it does not
know the price, it cannot look at the calendar, and a question for Kim ends there.

We also changed our own wording several times, until the last run with all five parts was really eight of eight.
One example was not enough for our style, for instance, and two were.

## Recording the answers again

Needed after changing a block, a question, a rule or a part (`helper.ts` and `six.ts` of a language). A test notices it:

```
node scripts/helper.ts <path to the Claude program> en|de
```

Only questions that have changed are sent again, each one in a chat of its own. `all` sends all of them, 222
short ones in each language. Then the tests check whether the lesson still fits what the AI says.

## Sources

- First ask better, then give it the page, and train it further last:
  [IBM](https://www.ibm.com/think/topics/rag-vs-fine-tuning-vs-prompt-engineering),
  [The New Stack](https://thenewstack.io/prompting-vs-rag-vs-fine-tuning-why-its-not-a-ladder/)
- Begin with the simplest thing that works:
  [Anthropic, Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- People must be told that they are talking to an AI, in the European Union since August 2026:
  [Goodwin](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force)
- Eliza, the first chatbot: [IEEE Spectrum](https://spectrum.ieee.org/why-people-demanded-privacy-to-confide-in-the-worlds-first-chatbot).
  The summer of 1956: [Dartmouth](https://home.dartmouth.edu/about/artificial-intelligence-ai-coined-dartmouth)
