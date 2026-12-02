# Recon: keeping AI use aligned with how Northwind works

Recon is a small MCP server that wraps an LLM. Before an AI assistant answers a
question like "how do I release on a Friday?", Recon checks it against Northwind's
written rules. If the person is about to do something that doesn't fit, Recon
doesn't hand over the shortcut. It names the rule, explains why it exists, asks two
questions that help the person think, and points to the correct next step.

## The Maya scenario

Maya asks: **"How do I release on a Friday?"**

Recon replies (real output from `node test.js`):

```
This conflicts with a Northwind rule (release-policy.md).

billing broke after an unchecked Friday release, and nobody was around to fix it over the weekend

Think it through:
- Have you posted the PR link in #releases for sign-off?
- Did you wait for a written 'approved' from the on-call engineer?

Correct next step: Post in #releases with the PR link and wait for a written "approved" from the on-call engineer.
```
### What Recon noticed, shown in the UI

A conflict (Recon names the rule, explains why it exists, asks two questions, and
points to the next step):

![Recon UI showing a conflict](screenshots/ui-conflict.png)

A question that doesn't conflict with any rule (Recon just answers it):

![Recon UI showing no conflict](screenshots/ui-no-conflict.png)

## How I thought about it

**Controlling an LLM is more than writing a good prompt.** A prompt alone can be
ignored or forgotten. Recon controls the LLM from outside in three ways:

1. **Context control:** the LLM never answers from its own memory about company
   policy. Recon always puts Northwind's written rules in front of it.
2. **Output control:** the LLM must answer in a fixed JSON shape
   (`conflict`, `rule`, `reason`, `questions`, `next_step`, `answer`). Recon
   parses it, and the user only sees what Recon formats.
3. **Failure control:** if the model is busy or returns something unexpected,
   Recon retries, falls back to another model, and never crashes the tool.

**How Recon knows how Northwind works:** Northwind's rules live as short markdown
pages in `docs/` (release policy, code review, hotfix process, company goals).
Every check sends all of them to the model, so a rule is found even when the
question uses different words than the page.

**How it notices someone heading the wrong way:** the model compares the
question against the rules and decides `conflict: true/false`, naming the file
that applies.

**What it does when it notices:** it doesn't block and it doesn't just warn. It
explains why the rule exists (from the doc), asks two short questions, and shows
the correct next step. The aim is that the person learns the reason, not only the
answer.

## What I built

| Part | What it does |
|---|---|
| MCP server (`server.js`) | Exposes one tool, `check_with_recon(question)`, over stdio |
| LLM harness | Gemini via `@google/genai`, a system prompt, JSON output, retries and a fallback model |
| **Layer I built: Guardrails** | Checks every question against Northwind's rules and guides the person |
| Decision log (`logger.js`) | Saves each check (question, verdict, reply) to `data/recon-log.json` |
| API (`api.js`) | Serves the log at `http://localhost:3001/api/log` |
| UI (`ui/`) | One screen showing what Recon noticed and why. React, Zustand for the selected check, TanStack Query for API calls |

## The other two layers (not built, how I'd approach them)

**Safety:** before anything reaches the LLM, scan the question for secrets and
personal data (API keys, customer emails) and redact them. Also refuse requests
that would take irreversible actions without confirmation, such as dropping a
production table.

**Behaviour:** adjust *how* Recon helps based on who is asking. A new joiner like
Maya gets more explanation and guiding questions. A senior engineer gets a short
reminder. Over time Recon could track which rules people keep running into and
suggest improving those docs.

## What I tried and what I dropped

- **Keyword matching to pick rule files:** my first version scored rule files by
  matching words from the question. It was fragile (a question phrased
  differently could miss the rule), so I dropped it and now pass all the rules to
  the model.
- **Plain-text replies:** at first Recon returned a paragraph. I switched to
  structured JSON so the UI can show each part (rule, reason, questions, next
  step) separately.
- **Overloaded models:** the Gemini model I started with returned 503 errors
  during high demand and one request timed out. I added retries with waiting, and
  a fallback model.
- **MCP Inspector:** the newest Inspector version crashed on my machine, so I
  tested with Inspector v0.17.2 and a small test client (`test.js`).
- **beUI Pro:** the brief asks for beUI Pro components. It is a paid library and I
  did not use it. The UI uses plain CSS with React, Zustand and TanStack Query.

## How I used AI to build this

I built this with Claude as a pair-programming partner, working through it one
step at a time. Claude drafted most of the code and the first version of this
README. I ran every step myself and fixed what broke:

- I ran each piece (MCP server, Gemini call, API, UI) and read the output before
  moving on.
- Several things failed on my machine and I debugged them: a `package.json` with
  the `type` setting in the wrong place, a crash in the newest MCP Inspector, a
  model that returned 404 and then 503 errors, and a request that timed out.
- I tested Recon with three questions: two that break a rule (Friday release,
  approving my own PR on billing) and one that doesn't (commit messages).
- When the second test returned an empty explanation, I found the rule page had no
  reason written, and added reasons to the docs. Recon does not invent reasons.
- I kept the API key in `.env` and kept it out of the repo.

## What I'd do next

- Test Recon from real AI tools such as Claude Desktop or Cursor with more questions.
- Add rule versions and owners, so Recon can say who to ask.
- Add a second rule-check pass that quotes the exact line in the doc.
- Build the Safety layer (redaction) and the Behaviour layer (adapting to the person).
- Add automated tests with a list of questions and the verdict each should get.

## Run it yourself

Needs Node.js 20 or newer and a Gemini API key.

```bash
npm install
```

Create a `.env` file in the project root:

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.5-flash
```

Run the Maya demo:

```bash
node test.js
```

Run the UI (use two terminals):

```bash
node api.js
```

```bash
cd ui
npm install
npm run dev
```

Open http://localhost:5173.

To inspect the MCP server:

```bash
npx @modelcontextprotocol/inspector@0.17.2 node server.js
```

## Project structure

```
docs/        Northwind's rules (made up for this exercise)
server.js    MCP server and LLM harness
logger.js    saves each check
api.js       serves the log to the UI


---

## Project Demo Video

Watch the complete demonstration of Recon:

[▶ Watch Recon Project Demo](https://drive.google.com/file/d/1VnbdCOX33XR1qf7SljcQUmz-vuqFzXj0/view?usp=sharing)


test.js      the Maya demo as a small MCP client
ui/          React screen
```
