# SlotGuard

Dental multi-agent cancellation and chair-recovery desk. When a patient cancels at the last minute, a LangGraph team of AI agents decides who should get the slot, checking lab delivery, medical clearance, and expiring insurance before anyone is contacted, and then drafts the outreach.
## Stack

Next.js (App Router, TypeScript strict, Tailwind) · LangGraph.js (`StateGraph`) · `@langchain/openai` (LiteLLM → Claude for production) · Vercel AI SDK (`createUIMessageStream` + `useChat`) · React Flow · Framer Motion · zod · Vitest.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in values; never commit .env.local
npm run dev
```

`.env.example` defaults to `LLM_PROVIDER=litellm` with every value empty, so runs fail closed with a clear config error until real values are filled in. Set `LLM_PROVIDER=openai` and `OPENAI_*` to test with OpenAI; set `LLM_PROVIDER=litellm` and `LITELLM_*` for Claude. `GET /api/health` reports whether the active provider is configured and its label and models (it never returns key values or base URLs).

### Passcode gate (protects the LLM budget)

`APP_PASSCODE` is required in every environment, including `npm run dev`. `src/proxy.ts` sends every page to `/unlock` and answers every API route with `401` until the visitor enters the passcode. `/api/orchestrate` and `/api/health` also check access themselves, so the proxy is not the only defense. A correct passcode sets an `HttpOnly` signed cookie that lasts 12 hours. Changing `APP_PASSCODE` signs everyone out. Each IP gets 8 wrong guesses per 15 minutes (counted in memory, per server instance).

If `APP_PASSCODE` is empty, the whole app stays locked (fails closed) and `/unlock` explains what to set. Tests sign their own cookie with a test passcode, so `npm test` needs no setup.

Keep a spend cap on the provider key too: the passcode limits who can run the app, and the cap limits how much any one person can spend.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest: deterministic tools, every preset's expected block, graph routes and fallbacks (scripted model, zero spend), API route |

## Adding a preset

Add a file in `src/lib/fixtures/presets/` exporting `{ id, order, tag, title, whatToWatch, changeNotice?, note, plainNote, slotId, candidateIds, labCaseOverrides, expected }` and register it in `presets/index.ts`. The graph, prompts, tools, and tests are generic.
