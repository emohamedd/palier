# Palier

A maintenance technician stands in front of a stopped machine. The display says E42. Palier opens the manufacturer's manual at the right page, highlights the sentence, and turns it into a guided repair. When the manual does not answer, it says so.

![The public page, with a conveyor drive unit in 3D](docs/home.jpg)

| Answer with its page | Guided repair |
| --- | --- |
| ![E42 answered from page 4 of the manual](docs/answer.jpg) | ![Lockout steps before the repair](docs/repair.jpg) |
| **The machine and its parts** | **On a phone** |
| ![Exploded drive unit](docs/machine.jpg) | <img src="docs/phone.jpg" width="260" alt="The marked page stays in view on a phone"> |

## What it does

- **Finds the answer** from a fault code, a symptom in everyday words, a part, or a photo of the display. In French and English.
- **Quotes, never rewrites.** Steps, torques and warnings are copied word for word from the PDF, each with its page. The page view moves to the sentence being read.
- **Refuses.** No passage, no answer. The question goes to the maintenance manager, who sees what the manuals are missing.
- **Guides the repair.** Repair steps stay closed, on the server too, until every lockout step is ticked. The report is written from what was ticked.
- **Keeps what colleagues know.** A trick becomes a workshop note. A manager checks it before anyone else sees it, and it is never mixed with the manufacturer's text.
- **Follows revisions.** A new revision replaces the old one, and open repairs based on the old one show a warning.

## Measured, with its mistakes

45 right answers out of 50 questions, median 0.6 s on a laptop without a graphics card. A wrong answer is one that points to the wrong passage, or fails to refuse.

| Questions | Right |
| --- | --- |
| Fault codes | 12/12 |
| Values to look up | 8/8 |
| Questions the manual does not cover | 11/12 |
| Symptoms and repairs in everyday words | 14/18 |

How this was measured matters more than the number:

- The 50 questions were never used to adjust the search. They replace a first set, on which an earlier version got 44. Once I had used its mistakes to improve the search, that set was retired to the practice questions.
- They cover three short fictional manuals. Real manuals are longer and messier, so expect another result. Put your own questions in `engine/app/questions.py` and run the same test.
- Every install runs the test on first start and shows the result, mistakes included, on the public page.

The five mistakes, all on the public page: three questions wrongly refused, one that got a general safety paragraph instead of the lockout procedure, and one about a Bluetooth headset that should have been refused.

## Run it

You need Docker, about 6 GB of disk and 4 GB of free memory.

```bash
docker compose up -d --build --wait
```

Then open http://localhost:3100. The first build downloads two language models, so it takes a few minutes. Three fictional machines and one-click demo accounts are ready to use.

For a real workshop, copy `.env.example` to `.env`, set `SEED_DEMO=false` and a database password, start, then add the first person:

```bash
docker compose exec engine python -m app.add_user you@company.eu "Your Name" manager
```

## How it works

```mermaid
flowchart LR
  PDF[PDF manual] --> R[Reader: steps, tables, warnings, with page and position]
  R --> DB[(PostgreSQL and pgvector)]
  Q[Question or photo] --> C{Fault code?}
  C -- yes --> A[Row of the table and its procedure]
  C -- no --> S[Shortlist by words and meaning]
  DB --> S --> J[Second model reads question and passage together]
  J -- high score --> A2[Quoted passage]
  J -- low score --> N[Refusal, sent to the manager]
```

| Part | Built with |
| --- | --- |
| Site and app | Next.js 16, React 19, TypeScript, Tailwind 4, Motion, three.js |
| Engine | Python 3.13, FastAPI, pdfplumber, Tesseract |
| Search | pgvector, `paraphrase-multilingual-MiniLM-L12-v2`, `bge-reranker-v2-m3` in int8, on the processor |
| Data | PostgreSQL 17 |

Both models run on your own server, with no outside account and no cost per question.

**Optional AI summary.** Set `LLM_BASE_URL` to any endpoint compatible with the OpenAI API. The summary is labelled as AI, and thrown away unless every sentence cites a passage and every number exists in that passage. The quoted answer never depends on it. If the endpoint is an outside service, the question and the quoted passages are sent to it.

**Optional MCP server.** Set `MCP_TOKEN` to let other assistants read machines, answers and open work orders at `/mcp` on the engine. Read-only.

## Europe

The design takes three texts into account: the [Machinery Regulation (EU) 2023/1230](https://single-market-economy.ec.europa.eu/sectors/mechanical-engineering/machinery_en), which applies from 20 January 2027 and accepts digital instructions under conditions (QR plate, download, print, model and revision shown); [article 50 of the AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) (AI text is labelled); and the [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (data stays on your server, photos are erased after reading). Palier is not certified and does not replace a compliance check.

## Tests

```bash
docker compose -p palier-test -f compose.yaml -f compose.test.yaml up -d --build --wait web
```

```bash
docker compose -p palier-test -f compose.yaml -f compose.test.yaml run --rm tests
```

```bash
cd web && npm ci && npx playwright test
```

39 engine tests: every step of the demo manuals read word for word, photos, access rights, requests from other sites, lockout order, a language model that lies. 16 browser tests: the whole repair from photo to approved note, manuals, phone, WCAG 2.2 AA rules checked by axe, and no console error on any page.

## Limits

- A support tool. The manual and the site's safety rules come first.
- Answers come from manuals with real text or clean scans. Drawings are shown, not understood.
- Manuals in other languages are accepted but only French and English are tested.
- The AI summary was tested with a stand-in model, not with a commercial one.
- Login attempts are counted in memory, so run a single engine process.

The manufacturer, machines, people and history are fictional. The photos were generated with Gemini. [MIT licence](LICENSE).
