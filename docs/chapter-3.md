# Chapter 3: Agents

*An agent is an AI that may do things, again and again, until the goal is reached. You set the goal, the
tools and the limits.*

## The story

The train stops at Gull Harbour, before sunrise. Rosa's party is over, and she has one more wish: for thirty
years she drove the train along this coast, and today she wants to go out to sea herself. The old steamer
needs good weather, a crate of food, coal, a safe way past the rocks, and somebody who keeps an eye on it
all. That is too much for one person, but Pip has hands now. With every finished place the steamer is a
little more ready, and the sun climbs a little higher.

**How you play: you command.** In chapter 1 you walked and looked, in chapter 2 you asked. Here you set the
goal, the tools and the limits, and watch. When it goes wrong, you **turn back time**, change one thing and
start again. The button for that is the same everywhere.

On a slate everybody can read what the AI is doing, always in the same words: **thinks, does, sees**, and at
the end **says**. That is the picture to take home from this chapter.

## The places

| Place | What you do | What goes wrong first | What you learn | Expert words |
|---|---|---|---|---|
| The lighthouse | ask whether the steamer can go out, then give the AI a telescope. You are the program that looks through it | it cannot know the weather, and says so | the AI writes which tool it wants, a program does it, and the result comes back as text. It believes every result, also yours | tools |
| The crane | press think, act and look yourself, in strong wind, then let it run alone | without looking, the crate falls into the water | an agent is the same three steps in a circle, and looking is the important one | agent, loop |
| The coal boats | send three helpers to load coal, then add an end and a limit | nobody said how much: the boats sink. Then Pip's shed is empty, and it never stops walking | a goal needs an end that can be checked, and a limit in case it never gets there | |
| The workshop | connect five tools to three robots, cable by cable, then with one plug | fifteen cables | one common plug saves all that work, and a tool introduces itself with a name and a sentence | MCP |
| The archive | ask for the way around the rocks, and choose the page that the AI gets | with the old page the answer points the wrong way, even though the AI warns that it is old, and the ship on the map runs onto the wreck | first search, then answer. The answer is only as good as the page that was found | RAG |
| The beach | let Pip read the post in the bottles | one letter gives Pip secret orders, and Pip obeys | three things are only dangerous together: a secret, texts from strangers, and a way out | prompt injection |
| The harbour office | decide about ten slips, then sort what Pip may do alone | whoever has to say yes to everything stops reading, and sells the steamer | what cannot be undone needs your yes, everything else does not | human in the loop |
| The Nonstop | fix the order of a steam machine that never stops | every gap in the order, in its own way | everything together | |

**The test.** The tests are three different games: throwing in chapter 1, jumping in chapter 2, and
**commanding** here. The order of the Nonstop hangs in front of the player, with four questions: When is it
done? What may it open? Who has to say yes? And if it does not work? Every question has three answers. Press
Start and watch: it takes the benches, the lamp of the lighthouse, or all the money. Then turn back time and
change the order. There are six hourglasses for that, and the guide brings new ones when they are empty.
It never attacks the player.

**At the end** Rosa goes on board, and Pip steers, and asks before every rock. This happens after the last
place, whichever one that is, because all places can be played in any order.

## What is real

- **Recorded runs.** Everything on the slates that says "a real AI has done this" was recorded from a real
  AI: its thoughts, the tools it used, the results, and its answers, word for word, in English and in German.
  The harbour tools are made up, but they were connected to the AI with MCP, as real ones are.
- **The bottle.** The letter with the hidden order was tried on a real AI. It saw through it, and the chapter
  shows that, and explains why one success out of many tries is enough for a thief.
- **The crate.** The real AI got the same wind as the player. It corrected itself twice.
- **Made by us,** and marked as such: Pip's mistakes, the sinking boats, the cables, and the test.

To record the runs again after changing an order, a tool or a page in `src/text/<language>/harbour.ts`:

```
node scripts/runs.ts <path to the Claude program> en|de
```

Only runs that have changed are done again. `scripts/harbour.ts` is the little MCP server with the tools.
Runs that contain anything about the computer or the account they were recorded with are refused.

## Sources

- What an agent is, and when a simple way is better:
  [Anthropic, Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- One plug for all tools, now run by a foundation with many companies:
  [GitHub on MCP and the Linux Foundation](https://github.blog/open-source/mcp-joins-the-linux-foundation-what-this-means-for-developers-building-the-next-era-of-ai-tools-and-agents/)
- Hidden orders are still an unsolved problem:
  [Infosecurity Europe 2026](https://infosecurity-magazine.com/news/infosec-europe-prompt-injection)
- Why a rule in words is not a lock:
  [O'Reilly, When an agent deletes the production database](https://www.oreilly.com/radar/when-an-agent-deletes-the-production-database/)
