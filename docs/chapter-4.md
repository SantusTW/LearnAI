# Chapter 4: Pictures, voices and fakes

*A picture is no proof any more. Ask where it comes from.*

## The story

The train stops at a film studio, at night. Pip has new eyes and wants to see everything. But something is
wrong here: a photo in the morning paper shows Rosa stealing the lamp of the lighthouse. Rosa was never
there. The player becomes a detective and finds out, place by place, how such a picture is made, how one
notices it, and who did it.

**How you play: you investigate.** Every place is a case. You make a fake yourself first, and then you learn
what protects you from it. Your eyes do not: that is the point of the chapter.

## The places

| Place | What you do | What goes wrong first | What you learn | Expert words |
|---|---|---|---|---|
| The darkroom | order a picture, and watch how it comes out of the noise | the picture of Rosa with the lamp looks as real as the others | a picture AI only takes away noise, step by step. It does not know if it ever happened | diffusion |
| The prop store | order a clock that shows six | it shows ten past ten, again and again | it has learned how things usually look, not how they work | |
| The camera | look through Pip's eyes, at a big photo | the clock in the photo is only four tiles, so Pip guesses | pictures are cut into tiles, and small things get lost. Cut out what matters | multimodal |
| The sound booth | listen to voices, and copy one | nobody can hear which one is real, and the guide itself is a voice from a computer | a voice proves nothing, and one asks before copying it | |
| The evidence room | sort pictures into real and painted, by looking | about half of them are wrong, as with a coin | three questions help: who showed it first, who was there, who else reports it | deepfake |
| The customs | look for a hidden seal with a lantern | painted again, the seal is gone | a seal proves that an AI made it. No seal proves nothing | watermark |
| The phone box | pick up the phone: Pip needs money, quickly and secretly | it sounds exactly like Pip | hang up, call back, and agree on a secret word | |
| The Copycat | choose the tool that finds the fake, and keep an eye on it | nobody can see which one is the fake | everything together | |

**The test** is a game of hide-and-seek. Four times, the Copycat hides one fake among real things: a picture, a
report, a phone call, and at last a false Pip. They all look the same. First the player chooses the tool that
helps, the seal, the source, calling back or the secret word, and for a moment it shows which one is the fake. Then
everything changes places, and one has to keep an eye on it. The Copycat is not evil. It only wanted to be seen,
and at the end it gets a job in which copying is allowed.

## What is real

- **The picture AI.** A diffusion model with about 370,000 numbers paints in the browser, and every picture that
  comes out of the noise is its own. It was trained for this chapter with 60,000 little pictures, which
  `src/data/drawings.ts` draws. Nobody ever showed it Rosa with the lamp.
- **Ten past ten.** In its first pile, 95 of 100 clocks show ten past ten. For the second pile, the same AI went
  on learning, with clocks of every hour.
- **The seal.** Every dot gets a little brighter or darker, in a pattern that only the lantern knows
  (`src/ai/seal.ts`). The bar shows what is really measured after a cut, after darkening, and after painting
  the picture again.
- **Pip's tiles.** The shrinking and the cutting are real. What Pip says about it is written by us.
- **The voices.** Everybody in this game speaks with a voice from a computer. None of them belongs to somebody who
  was not asked.
- **Made by us,** and marked as such: the story, the paper, the call and the Copycat.

To train the picture AI again, on your own computer (nothing is sent anywhere):

```
node scripts/painter.ts <voice tool> [how many steps] [clocks]
```

## Sources

- People recognise fakes in about 55 of 100 cases, which is hardly better than a coin (56 studies):
  [Diel and others, 2024](https://doaj.org/article/a2803c8a1b9441458f000fd0fe82ea47)
- Why picture AIs paint clocks at ten past ten:
  [designboom](https://www.designboom.com/technology/ai-cant-generate-correct-analog-clocks-tell-time-why-01-14-2026/),
  and why writing and counting are difficult: [The Conversation](https://theconversation.com/if-ai-image-generators-are-so-smart-why-do-they-struggle-to-write-and-count-208485)
- The secret word, and calling back:
  [NPR](https://www.npr.org/2024/12/24/nx-s1-5235265/how-to-protect-yourself-from-holiday-ai-scams),
  [Scientific American](https://www.scientificamerican.com/article/a-safe-word-can-protect-against-ai-impostor-scams/)
- The video call in Hong Kong: [Fortune](https://fortune.com/europe/2024/05/17/arup-deepfake-fraud-scam-victim-hong-kong-25-million-cfo/)
- Hidden seals and labels, and what is left of them:
  [eWeek](https://www.eweek.com/news/google-synthid-detector-ai-image-screenshot/),
  [research on seals and labels](https://arxiv.org/pdf/2603.02378)
- Marking pictures is a duty in the European Union since August 2026:
  [Ropes & Gray](https://www.ropesgray.com/en/insights/viewpoints/2026/08/102nfqm/you-talkin-to-me-operationalising-the-eu-ai-acts-transparency-obligations)
- The paper fairies of 1917: [history.com](https://www.history.com/articles/cottingley-fairies-altered-photos-hoax)
