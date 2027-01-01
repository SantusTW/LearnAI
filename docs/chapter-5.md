# Chapter 5: AI and us

*AI does not decide how we live with it. People do.*

## The story

Pip can talk, listen, act and see by now. But should it do everything that it can? The train stops in a
town on a river, and the town has to decide how it wants to use AI. In the evening there is a meeting,
and everybody may vote. Before that, the player visits seven places. With every one of them the year moves on, from
spring to the first snow, and the town changes.

**How you play: you decide.** In chapter 3 there was a right order. Here, many questions have more than
one good answer, and the game says so. What it does not accept is that somebody is left out.

## The places

| Place | What you do | What goes wrong first | What you learn | Expert words |
|---|---|---|---|---|
| The glass letterbox | black out what the AI does not need | the whole street can read the letter | names, numbers and other people's secrets stay out. The answer is just as good | |
| The job office | let a small helper learn from 200 old decisions, and test it with twins | it is unfair, and covering up the address does not help | it learns our mistakes, too. Test it: the same person twice, with one difference | bias |
| The mirror shop | click on the answer you like better. A thousand customers do the same | the helper flatters, even about medicine | it learns what people like, not what is true. Ask what speaks against it | alignment |
| The power station | choose an engine for every job | with the large one for everything, the lights go out | one question needs very little, a million need a lot. Small is often enough | inference |
| The bakery | sort the tasks of a job | the question "will it take her job?" has no answer | ask which tasks change, and who decides about the time that is won | |
| The library | send people to the counter or to the shelf | the AI behind the counter changes overnight. The one from the shelf cannot be called back | both ways have a good and a bad side | open weights |
| The court | say who answers for a mistake | "the AI did it" does not count | whoever uses it answers for it, and builds a fence around it | |
| The town meeting | choose ideas for nine coins, until two thirds raise their hands and no group is left out | the cheapest idea is to let the AI decide alone | everything together | |

**The test** is a puzzle about people: 24 of them, six groups, ten ideas and nine coins. Nobody is wrong here,
they only need different things. There are fourteen ways to win it.

## What is real

- **The helper in the job office** learns in the browser from 200 decisions, with three numbers that one can
  watch (`src/ai/fair.ts`). Nobody has told it to be unfair. The unfairness is in the decisions, and the
  club gives the address away.
- **The helper in the mirror shop** really learns from clicks, those of the player and those of a thousand made-up
  customers (`src/ai/taste.ts`). It is the same idea that large AIs are trained with after their reading.
- **The vote.** What every single one of the 24 people wants is written down in `src/data/town.ts`, and the
  hands are counted.
- **The 0.24 watt hours** for one question were measured by Google in 2025. That a town or the world needs so much for
  its questions is our own calculation with that number, and an estimate.
- **Made by us,** and marked as such: the people, the letters, the lamps of the power station, and the third case in court.

Laws are different from country to country. Nothing in this chapter is legal advice.

## Sources

- The program of Amazon that marked women down:
  [MIT Technology Review](https://www.technologyreview.com/2018/10/10/139858/)
- When ChatGPT flattered too much: [OpenAI, 2025](https://openai.com/index/expanding-on-sycophancy/)
- Power for one question: [Google Cloud](https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference),
  and how many questions there are: [TechCrunch](https://techcrunch.com/2025/07/21/chatgpt-users-send-2-5-billion-prompts-a-day/)
- Jobs and tasks: [International Labour Organization, 2025](https://www.ilo.org/publications/generative-ai-and-jobs-2025-update)
- Open weights are not open source:
  [Harvard](https://hsph.harvard.edu/advanced-learning-academy/news/open-source-vs-open-weight-models/)
- Air Canada and its chatbot: [CBC](https://www.cbc.ca/amp/1.7116416). The six made-up judgements:
  [ABA Journal](https://abajournal.com/web/article/lawyers-who-doubled-down-and-defended-chatgpts-fake-cases-must-pay-5k-judge-says)
- The AI Act and its levels of risk:
  [European Commission](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai)
- Asking a company what it has saved:
  [European Commission](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/dealing-requests-individuals_en)
- What the little robots know: [X-rays in Sweden](https://www.lunduniversity.lu.se/article/ai-support-breast-cancer-screening-fewer-missed-cancer-cases),
  [traffic lights](https://blog.google/company-news/outreach-and-initiatives/sustainability/google-ai-project-greenlight/),
  [warm houses in Odense](https://www.ramboll.com/projects/energy/meta-surplus-heat-to-district-heating),
  [age limits](https://help.openai.com/sr-rs/articles/8313401-is-chatgpt-safe-for-all-ages)
