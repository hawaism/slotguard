<div align="center">

<img src="docs/logo.svg" alt="SlotGuard logo" width="72" height="72" />

# SlotGuard

### Fill the empty chair with the *right* patient.

A multi-agent AI decision desk for dental clinics. When a patient cancels at the last minute, SlotGuard picks who should get the open slot: safely, profitably, and before their insurance runs out. Nobody is contacted until that decision is made.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![LangGraph.js](https://img.shields.io/badge/LangGraph.js-StateGraph-1C3C3C?logo=langchain&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)
![Claude](https://img.shields.io/badge/LLM-Claude_via_LiteLLM_%7C_OpenAI-D97757)

[The problem](#-the-problem) · [The solution](#-the-solution) · [Demo](#-demo-walkthrough) · [How it works](#-how-it-works) · [Architecture](#-architecture) · [Getting started](#-getting-started) · [Roadmap](#-roadmap--future-scope)

<br />

<img src="docs/screenshots/hero.png" alt="SlotGuard landing page: Fill the empty chair with the right patient" width="100%" />

</div>

---

## ✨ At a glance

| | |
|---|---|
| **What it is** | A decision step that runs *before* outreach: a team of 12 LangGraph nodes reads the front desk's cancellation note, checks every waiting-list patient for revenue, insurance deadlines and clinical safety, debates the close calls, and drafts the text message. |
| **Who it's for** | Dental front desks and practice owners who lose revenue to last-minute cancellations. |
| **Core principle** | **The AI argues, the code decides.** Every dollar amount comes from deterministic tools. Every AI output is checked against a schema, the computed numbers and fixed rules before anyone sees it. |
| **Models** | Works with **Claude** (through a LiteLLM proxy) or **OpenAI**. You switch with one environment variable. Nodes ask for a **fast** or **smart** tier, and you choose the model behind each tier, so you can trade cost for reasoning quality without touching code. See [Model providers & tiers](#model-providers--tiers). |
| **Speed** | A full debate run makes 10 AI calls (7 fast + 3 smart). In test runs it finished in 11 to 16 seconds. |
| **Safety net** | Every AI call has a deterministic fallback, so a run always finishes, even if the model times out or returns bad output. |

---

## 🦷 The problem

A cancelled dental hour costs the clinic its revenue. Many clinics already use auto-fill tools: some text the waiting list and book whoever replies first, and newer AI tools can even phone patients. **They all assume that if a patient fits the time slot, they should be booked.**

In dentistry, that assumption breaks in ways that cost money and trust:

- 🧪 **The lab hasn't delivered the crown.** The patient arrives and can't be treated, so the hour is lost anyway.
- 💊 **The patient needs antibiotics first** (for example, because of a heart condition), and nobody has confirmed they took them.
- 🩺 **Medical clearance is still pending** from the patient's physician.
- 💸 **Insurance is about to reset.** One patient has $640 of coverage that expires in 18 days. Another has plenty of time left. The usual "highest-value patient" rule can't see the difference.

```mermaid
flowchart TD
    X["8:00 AM patient cancels"]
    X --> A["Typical auto-fill tool"]
    X --> S["SlotGuard"]
    A --> A1["Texts the highest-value<br/>patient who fits: Linda"]
    A1 --> A2["Linda arrives, but her<br/>crown is still at the lab"]
    A2 --> A3["❌ Wasted hour,<br/>unhappy patient"]
    S --> S1["Checks lab, clearance<br/>and insurance deadlines"]
    S1 --> S2["Vetoes Linda, debates<br/>Michael vs. Jennifer"]
    S2 --> S3["✅ Offers Michael the slot<br/>$980 recovered<br/>$640 insurance used"]

    classDef bad fill:#fdecea,stroke:#c0392b,color:#1a1a1a
    classDef good fill:#e3f3ef,stroke:#0f7a68,color:#1a1a1a
    class A,A1,A2,A3 bad
    class S,S1,S2,S3 good
```

## 💡 The solution

SlotGuard is the **decision layer** that sits between "a slot just opened" and "text a patient":

1. **Intake** reads the front desk's free-text note (for example, `Mrs. Williams cxl'd her 8am crown prep w/ Dr. Mitchell, op 2, 90 min — has a fever`) and checks it against today's schedule.
2. **Three specialist agents run in parallel:** a Revenue Analyst prices each treatment, an Insurance Analyst works out how much coverage each patient can still use and when it expires, and a Safety Reviewer blocks anyone who can't safely be treated today.
3. **A fixed, rules-only ranking** (no AI) removes vetoed patients, scores the rest, and decides whether a debate is needed.
4. **Two AI advocates debate:** the *Revenue Advocate* argues for chair revenue and medical urgency, and the *Patient Advocate* argues for the patient's wallet and expiring insurance. Each gives an opening and a rebuttal.
5. **A senior AI makes the final decision.** Code validates that decision against strict override rules.
6. **A patient message agent** drafts a ready-to-send SMS and a front-desk call script, with a backup patient if the first one declines.

If the note doesn't match the schedule, or nobody can safely take the slot, the run goes to the **Front Desk** branch instead. It uses templates only (no AI) and explains why.

### How SlotGuard compares

<img src="docs/screenshots/comparison.png" alt="Comparison of SlotGuard with waiting-list text tools, predictive scoring tools and AI messaging agents" width="100%" />

---

## 🎬 Demo walkthrough

> The screenshots below come from real runs of the app: Preset A, a front-desk escalation, and Preset C. These runs used the OpenAI provider. Set `LLM_PROVIDER=litellm` and the same graph runs on Claude. The AI wording changes from run to run and from model to model. The numbers and vetoes don't, because code computes them.

### 1. Choose a situation

Pick one of three preset cancellations. The situation panel shows the raw front-desk note, a plain-English translation, the open slot, and the patients on the waiting list.

<img src="docs/screenshots/situation.png" alt="Choose a situation: three preset cards and the situation panel" width="100%" />

### 2. Change the facts (optional)

Change one fact and watch the decision change with it. You can mark the crown as delivered, confirm a patient's antibiotics, move "today's date" closer to the insurance reset, edit the note, or remove patients from the waiting list. Shortcuts such as **"Patient not on today's book"** and **"Wrong doctor"** exercise the safety branch.

<img src="docs/screenshots/what-if.png" alt="Change the facts panel with note editor, lab status, date and waiting-list controls" width="100%" />

### 3. Watch the AI team work, live

Each agent lights up while it works, and the side panel narrates every step in plain English. Here the three specialists have finished, the Safety Reviewer has **vetoed** Linda, and the two advocates are writing their openings.

<img src="docs/screenshots/flowchart-running.png" alt="Agent flowchart mid-run: specialists done, Safety Reviewer vetoed, advocates debating" width="100%" />

### 4. Click any agent to see what it checked

Selecting the Safety Reviewer shows exactly why Linda was blocked: her crown is still at the lab and isn't due until tomorrow at 3 PM.

<img src="docs/screenshots/agent-detail.png" alt="Completed run with the Safety Reviewer selected, showing the lab veto" width="100%" />

### 5. Read the debate

The advocates start with different patients. In the rebuttal round, the Revenue Advocate switches to Michael, persuaded by his expiring $640 benefit. The turn that swayed the final decision is highlighted.

<img src="docs/screenshots/debate.png" alt="Two-round debate between the Revenue Advocate and the Patient Advocate" width="100%" />

### 6. Get the decision, with the "what a typical tool would do" contrast

<img src="docs/screenshots/decision.png" alt="Decision: offer the 8:00 AM slot to Michael Harris, $980 revenue recovered, $640 insurance used, $340 patient pays" width="100%" />

### 7. Ready-to-send outreach

A friendly SMS (code always adds the opt-out line) and a front-desk call script that names the backup patient. In this run the model wrote the word "copay", so the plain-language guardrail swapped in the standard template. The footnote tells you so.

<img src="docs/screenshots/outreach.png" alt="Ready to send: SMS to Michael and a front-desk call script" width="100%" />

### 8. Under the hood (for technical reviewers)

Shows the deterministic scoring table, the provider and call counts, whether the result matches the preset's answer key, and a full technical log of every tool call, veto, grounding check and validation result.

<img src="docs/screenshots/under-the-hood.png" alt="Under the hood: deterministic scoring table and technical log" width="100%" />

<details>
<summary><b>More screenshots:</b> front-desk escalation, near-tie debate, passcode gate</summary>

<br />

**The note doesn't match today's schedule.** Intake catches it, and the run stops before any waiting-list patient is contacted. The front desk gets specific feedback, and the run makes exactly one AI call.

<img src="docs/screenshots/front-desk.png" alt="Front-desk escalation: no patient named Mrs. Connor is booked today" width="100%" />

**Preset C, a genuine near-tie.** Robert is vetoed (antibiotics not confirmed). Mary and Emily are within 5% of each other, so the debate can legitimately change the outcome.

<img src="docs/screenshots/decision-near-tie.png" alt="Decision for Preset C: offer the 2:00 PM slot to Mary Anderson" width="100%" />
<img src="docs/screenshots/debate-near-tie.png" alt="Near-tie debate between Mary and Emily" width="100%" />

**Passcode gate.** It protects the LLM budget on public deployments.

<img src="docs/screenshots/unlock.png" alt="Passcode screen" width="360" />

</details>

---

## 🧠 How it works

### The agent graph

SlotGuard is a single LangGraph.js `StateGraph` with 12 nodes. Routing is always computed from state by code, never parsed from LLM text. A recursion limit of 10 rules out loops (the longest path is 7 supersteps).

```mermaid
flowchart TD
    IN["Cancellation note"] --> T["Intake<br/>reads the note,<br/>checks today's book"]

    T -- "patient + doctor match" --> R["Revenue Analyst<br/>prices treatment"]
    T -- "patient + doctor match" --> I["Insurance Analyst<br/>coverage + deadlines"]
    T -- "patient + doctor match" --> S["Safety Reviewer<br/>can veto"]
    T -- "no match" --> FD

    R --> RK{"Ranking<br/>fixed rules, no AI"}
    I --> RK
    S --> RK

    RK -- "2+ eligible and<br/>advocates disagree" --> PO["Revenue Advocate<br/>opening"]
    RK -- "2+ eligible and<br/>advocates disagree" --> BO["Patient Advocate<br/>opening"]
    RK -- "1 eligible, or both<br/>back the same patient" --> SC
    RK -- "0 eligible" --> FD

    PO --> PR["Revenue Advocate<br/>rebuttal"]
    PO --> BR["Patient Advocate<br/>rebuttal"]
    BO --> PR
    BO --> BR
    PR --> SC["Final Decision<br/>senior AI, validated by code"]
    BR --> SC

    SC --> OC["Patient Message<br/>SMS + call script"]
    OC --> OUT1["Ready-to-send<br/>outreach"]
    FD["Front Desk<br/>template only, no AI"] --> OUT2["Feedback<br/>to staff"]

    classDef llm fill:#e3f3ef,stroke:#0f7a68,color:#1a1a1a
    classDef smart fill:#d4ecff,stroke:#2563eb,color:#1a1a1a
    classDef code fill:#f3f4f6,stroke:#6b7280,color:#1a1a1a
    classDef veto fill:#fdf3e1,stroke:#c27c0e,color:#1a1a1a
    class T,R,I,PO,BO,OC llm
    class PR,BR,SC smart
    class RK,FD code
    class S veto
```

<sub>🟩 fast-tier LLM · 🟦 smart-tier LLM · ⬜ deterministic code · 🟧 LLM critic plus authoritative tool vetoes</sub>

### Meet the agents

| Node | Role | Model tier | Hard limits enforced by code |
|---|---|---|---|
| **Intake** | Parses the free-text note into patient, doctor, treatment, time and reason. | fast | `lookupBookedAppointment` checks the parse against today's book. If it doesn't match, the run goes to the Front Desk. The schedule is authoritative over the parsed fields. |
| **Revenue Analyst** | Writes a short urgency rationale for each patient. | fast | Fees come from the clinic's fee schedules (`priceTxPlans`), never from the AI. |
| **Insurance Analyst** | Explains each patient's usable and expiring coverage and what they'd pay. | fast | `evaluateBenefitClock` applies plan coverage %, frequency limits, deductible, annual maximum and plan-year reset. |
| **Safety Reviewer** | Critic that may *add* vetoes found in clinical notes. | fast | Tool vetoes (lab not ready, premed unconfirmed, clearance pending, no assistant) are final. An AI-added veto must quote the chart **verbatim** and contain a keyword for its category. Otherwise it is downgraded to an advisory flag. |
| **Ranking** | Merges vetoes, scores, picks each advocate's champion, chooses the route. | none | Pure function. |
| **Revenue / Patient Advocate** (×2 rounds) | Argue for a patient in ≤ 60 words, citing context fields. | fast (opening) · smart (rebuttal) | Must argue for an eligible patient, and openings must argue for the side's champion. Dollar amounts are checked against tool outputs, and jargon is flagged. |
| **Final Decision** | Weighs the debate and picks the winner. | smart | `validateVerdict` (see below). The summary is replaced by a template if it fails plain-language checks. |
| **Patient Message** | Drafts the SMS and call script for the validated winner only. | fast | Every amount must match the outcome. Jargon or an ungrounded amount switches to the template. Code appends the backup patient and "Reply STOP to opt out." |
| **Front Desk** | Hands the slot back with reasons. | none | Template only, zero AI calls. |

**AI calls per run:** 10 with a debate (7 fast + 3 smart) · 6 with consensus or a single eligible patient (5 fast + 1 smart) · 4 when nobody is eligible · 1 when the note doesn't match the schedule.

### Model providers & tiers

SlotGuard doesn't depend on one provider. **Nodes never name a model.** Each node asks for a **tier**, and the active provider maps that tier to a model you configure in `.env.local`:

| Tier | Used by | Claude (`LLM_PROVIDER=litellm`) | OpenAI (`LLM_PROVIDER=openai`) |
|---|---|---|---|
| **fast**: high-volume, structured work | Intake, Revenue Analyst, Insurance Analyst, Safety Reviewer, advocate openings, Patient Message | `LITELLM_MODEL_FAST`, for example a Claude Haiku alias | `OPENAI_MODEL_FAST`, for example `gpt-4.1-mini` |
| **smart**: judgment calls | Advocate rebuttals, Final Decision | `LITELLM_MODEL_SMART`, for example a Claude Sonnet alias | `OPENAI_MODEL_SMART`, for example `gpt-4.1` |

- **Switch providers with one variable** (`LLM_PROVIDER`), with no code changes. You can point both tiers at the same model, or put a stronger model only on the smart tier.
- **Claude runs through a LiteLLM proxy**, so the app talks to any OpenAI-compatible base URL (`LITELLM_BASE_URL`) and uses whatever model aliases that proxy exposes.
- **Structured output uses tool calling on both providers.** The smart tier uses `tool_choice: "auto"` plus a tool hint, because Claude Sonnet on Bedrock rejects a forced tool choice.
- Every call sets only `temperature` and `max_tokens`, with a 20-second timeout and one retry. If a call still fails, the node falls back to its deterministic template.
- The active provider and models appear in the app's **Under the hood** panel and in `GET /api/health`, which never shows keys or base URLs.

### Scoring

Ranking uses one transparent formula, applied only to patients who passed the safety check:

```text
score = production $  +  0.25 × expiring usable insurance $  +  50 × clinical urgency (1–4)
```

- *Expiring usable insurance* counts only when the patient's plan resets within **30 days**. Coverage that won't expire soon doesn't add urgency.
- The **Revenue Advocate's champion** is the patient with the highest production plus urgency. The **Patient Advocate's champion** is the patient with the most expiring coverage, then the lowest out-of-pocket cost.
- If both advocates back the same patient, the debate is skipped as unnecessary (`consensus`).

### "The AI argues, the code decides": verdict validation

The senior AI can only overrule the ranking when the call is genuinely close **and** it cites a valid argument from the debate:

```mermaid
flowchart TD
    P["Senior AI picks a winner"] --> E{"Eligible and<br/>not vetoed?"}
    E -- "no" --> F1["Rejected: rank 1 wins<br/>invalid_candidate"]
    E -- "yes" --> R1{"Is it the<br/>rank-1 patient?"}
    R1 -- "yes" --> OK["✅ Accepted"]
    R1 -- "no" --> B{"Score within 5%<br/>of rank 1?"}
    B -- "no" --> F2["Rejected: rank 1 wins<br/>outside_override_band"]
    B -- "yes" --> C{"Cites a valid<br/>debate turn for<br/>this patient?"}
    C -- "no" --> F3["Rejected: rank 1 wins<br/>uncited_override"]
    C -- "yes" --> OV["✅ Accepted as an override"]

    classDef ok fill:#e3f3ef,stroke:#0f7a68,color:#1a1a1a
    classDef no fill:#fdecea,stroke:#c0392b,color:#1a1a1a
    class OK,OV ok
    class F1,F2,F3 no
```

### Layered guardrails

| Layer | What it prevents |
|---|---|
| **Structured output** (zod schemas through tool calling) | Free-form or malformed model responses. |
| **Deterministic tools for every number** | Invented fees, coverage, out-of-pocket costs or day counts. |
| **Dollar grounding** (`assertGroundedDollars`) | Any `$` amount in AI text that a tool didn't produce. Abbreviations such as "$1.1k" are always rejected. |
| **Plain-language check** | Dental jargon (procedure codes, "SRP", "prophy", "copay"…) in text meant for patients and executives. |
| **Veto authority** | An AI clearing a safety block, or adding one without verbatim chart evidence. |
| **Verdict validation** | An AI decision that ignores the rules or isn't backed by the debate. |
| **`withFallback` on every AI call** | Timeouts, rate limits or schema errors breaking a run. The deterministic template is used, and the error is sanitized and shown. |
| **Recursion limit + state-derived routing** | Loops, or prompt-injected routing decisions. |
| **Passcode gate + spend cap** | Strangers burning the LLM budget on a public deployment. |

### Request lifecycle and streaming

The whole run streams to the browser as typed data parts, so each node lights up the moment it starts or finishes.

```mermaid
sequenceDiagram
    autonumber
    actor U as Front desk
    participant UI as Browser UI (useChat)
    participant PX as proxy.ts (passcode gate)
    participant API as POST /api/orchestrate
    participant G as LangGraph workflow
    participant T as Deterministic tools
    participant M as LLM (Claude via LiteLLM or OpenAI)

    U->>UI: Pick a situation, optionally change facts, click Run
    UI->>PX: POST { presetId, overrides }
    PX->>API: Signed cookie verified
    API->>API: Validate with zod, build scenario
    API->>G: graph.stream(streamMode: updates + custom)
    loop Each node in the graph
        G->>T: Price, insurance clock, safety, scoring
        G->>M: Structured tool call (fast or smart tier)
        M-->>G: JSON result, or error, then deterministic fallback
        G-->>API: Data parts: status, tool result, veto, debate turn
        API-->>UI: UI message stream
        UI-->>U: Node lights up, narration updates
    end
    G-->>API: Verdict and outreach, or escalation
    API-->>UI: data-run { finished, llmCalls, elapsedMs }
```

Streamed part types: `data-run`, `data-agent-status`, `data-tool-result`, `data-veto`, `data-flag`, `data-debate`, `data-verdict`, `data-outreach`, `data-escalation`, `data-node-error`.

### Demo scenarios

All patients, fee schedules, insurance plans and lab cases are **synthetic** (see `src/lib/fixtures/syntheticClinic.ts`). Each preset includes an answer key that the test suite checks. The answer key is never sent to an agent.

| Preset | The situation | What SlotGuard sees | Result |
|---|---|---|---|
| **A · Morning** | 8:00 AM, 90-minute crown slot with Dr. Mitchell opens up. | Linda has the highest value ($1,150), but her crown is still at the lab, so she's **vetoed**. The advocates debate Michael and Jennifer. | **Michael Harris:** $980 recovered, $640 of expiring insurance used, he pays $340. A typical auto-fill tool would have booked Linda. |
| **B · One fact changes** | Same morning, but the crown arrived early. | Linda is eligible and ranks #1. | **Linda Johnson:** $1,150 recovered. |
| **C · Afternoon** | 2:00 PM, 60-minute cleaning with the hygienist opens up. | Robert needs antibiotics first, and that isn't confirmed, so he's **vetoed**. Mary (score 620) and Emily (593.75) are within 5%, a genuine near-tie. | **Mary Anderson** or **Emily Thomas**: the debate decides. |

---

## 🧱 Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["SlotGuardApp<br/>React 19 + Tailwind 4"]
        FC["Agent flowchart<br/>React Flow"]
    end

    subgraph Server["Next.js 16 server, Node runtime"]
        PX["proxy.ts<br/>passcode gate"]
        OR["/api/orchestrate"]
        HL["/api/health"]
        UL["/api/unlock"]
        subgraph Graph["LangGraph.js StateGraph"]
            N["12 nodes<br/>with fallbacks"]
        end
        TL["Deterministic tools<br/>pricing, insurance,<br/>safety, scoring,<br/>grounding"]
        FX["Synthetic clinic<br/>fixtures"]
    end

    LLM["LLM provider<br/>Claude via LiteLLM<br/>or OpenAI"]

    UI -- "UI message stream" --> PX
    PX --> OR
    PX --> HL
    PX --> UL
    OR --> Graph
    Graph --> TL
    TL --> FX
    Graph -- "fast / smart tier<br/>models set in env" --> LLM
```

### Tech stack

| Layer | Technology |
|---|---|
| Framework | **Next.js 16** (App Router, Turbopack), **React 19**, TypeScript (strict) |
| Agent orchestration | **LangGraph.js** `StateGraph`: parallel fan-out, join edges, conditional routing, `concat` reducers for parallel writers |
| LLM access | `@langchain/openai` `ChatOpenAI` against an OpenAI-compatible endpoint: **Claude through a LiteLLM proxy**, or **OpenAI** directly. Nodes request a *tier* (`fast` / `smart`), and the models behind each tier are set in the environment. |
| Streaming | **Vercel AI SDK**: `createUIMessageStream` on the server, `useChat` on the client |
| UI | **Tailwind CSS 4**, **React Flow** (`@xyflow/react`), **Framer Motion**, `lucide-react` |
| Validation | **zod** for every request, LLM output and data part |
| Testing | **Vitest** with a scripted fake model (no API spend) |

### Project structure

```text
src/
├── app/
│   ├── page.tsx                  # Landing page + decision desk
│   ├── unlock/page.tsx           # Passcode screen
│   └── api/
│       ├── orchestrate/route.ts  # Streams one LangGraph run to the browser
│       ├── health/route.ts       # Provider config check (no LLM call, no secrets)
│       └── unlock/route.ts       # Passcode → signed HttpOnly cookie, rate-limited
├── components/                   # Flowchart, debate, decision, outreach, what-if, under-the-hood…
├── lib/
│   ├── graph/                    # StateGraph, state channels, 12 nodes, prompts, fallback templates
│   ├── tools/                    # Deterministic tools: pricing, insurance clock, safety, scoring, grounding
│   ├── fixtures/                 # Synthetic clinic + presets (with answer keys for tests)
│   ├── llm/                      # Tiered model factory, fail-closed env config, scripted test model
│   ├── stream/                   # LangGraph chunks → typed UI data parts
│   ├── schemas/                  # zod schemas shared by API, graph and UI
│   ├── auth/                     # Passcode gate (Web Crypto HMAC, works in proxy and routes)
│   └── ui/                       # View-model derivation, narration, node metadata, what-if logic
└── proxy.ts                      # Locks every page and API route behind the passcode
```

---

## 🚀 Getting started

### Prerequisites

- **Node.js 20.9+** (developed on 20.19)
- An API key for **one** provider. Either works for the full app:
  - **Claude**, through a **LiteLLM proxy** that exposes Claude models, or
  - **OpenAI**
- A model choice for each tier: one **fast** model and one **smart** model. They can be the same model.

### 1. Install

```bash
git clone https://github.com/hawaism/slotguard.git
cd slotguard
npm install
```

### 2. Configure

```bash
cp .env.example .env.local   # never commit .env.local
```

| Variable | Required | Description |
|---|---|---|
| `LLM_PROVIDER` | ✅ | `litellm` (Claude through LiteLLM, the default) or `openai` |
| `LITELLM_API_KEY` | if `litellm` | Key for your LiteLLM proxy |
| `LITELLM_BASE_URL` | if `litellm` | Proxy base URL (include `/v1` if it is OpenAI-compatible) |
| `LITELLM_MODEL_FAST` | if `litellm` | Model alias for fast-tier nodes (for example, a Claude Haiku alias) |
| `LITELLM_MODEL_SMART` | if `litellm` | Model alias for rebuttals and the final decision (for example, a Claude Sonnet alias) |
| `OPENAI_API_KEY` | if `openai` | OpenAI key |
| `OPENAI_MODEL_FAST` / `OPENAI_MODEL_SMART` | if `openai` | Fast-tier and smart-tier models (`.env.example` suggests `gpt-4.1-mini` / `gpt-4.1`) |
| `APP_PASSCODE` | ✅ | Passcode for the demo gate. The app stays locked while this is empty. |

Configuration **fails closed**. Missing or placeholder values produce a clear error that names the variable, never its value. `GET /api/health` reports which provider is active and its models, but never keys or base URLs.

### 3. Run

```bash
npm run dev
```

Open <http://localhost:3000>, enter your `APP_PASSCODE`, pick a situation, and click **Run SlotGuard**.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build (works without secrets; config is read lazily) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest: deterministic tools, every preset's answer key, graph routes and fallbacks (scripted model, zero spend), the API route, env parsing and the passcode gate |

### Passcode gate (protects the LLM budget)

`APP_PASSCODE` is required in every environment, including `npm run dev`. `src/proxy.ts` sends every page to `/unlock` and answers every API route with `401` until the visitor enters the passcode. `/api/orchestrate` and `/api/health` also check access themselves, so the proxy is not the only defense.

- A correct passcode sets an `HttpOnly`, HMAC-signed cookie that lasts **12 hours**.
- Changing `APP_PASSCODE` signs everyone out.
- Each IP gets **8 wrong guesses per 15 minutes** (counted in memory, per server instance).
- If `APP_PASSCODE` is empty, the whole app stays locked and `/unlock` explains what to set.

Keep a spend cap on the provider key too. The passcode limits *who* can run the app, and the cap limits *how much* any one person can spend.

### API

| Endpoint | Description |
|---|---|
| `POST /api/orchestrate` | Body: `{ "presetId": "A" \| "B" \| "C", "overrides"?: { labCaseStatuses?, premedConfirmations?, asOfDate?, note?, candidateIds? } }`. Returns a Vercel AI SDK UI message stream of typed data parts. Overrides are validated, and the note is limited to 300 characters. |
| `GET /api/health` | `{ status, llm: { configured, provider, providerLabel, models } }`. Makes no LLM call. |
| `POST /api/unlock` | Body: `{ "passcode": "…" }`. Sets the access cookie. |

### Adding a preset

Add a file in `src/lib/fixtures/presets/` that exports `{ id, order, tag, title, whatToWatch, changeNotice?, note, plainNote, slotId, candidateIds, labCaseOverrides, expected }`, then register it in `presets/index.ts`. The graph, prompts, tools, UI and tests are generic, and the new preset's `expected` answer key is tested automatically.

---

## 🧪 Testing

```bash
npm test
```

The suite runs fully offline. A **scripted model** (`src/lib/llm/scripted.ts`) stands in for the LLM, so the tests cover:

- **Deterministic tools:** pricing, insurance clock edge cases (frequency limits, deductibles, plan resets), safety vetoes, AI-veto verification, dollar grounding, the jargon filter.
- **Every preset's answer key:** scores, eligible and vetoed patients, champions, route, allowed winners, outcomes, backup and overruled patients.
- **Graph behavior:** every route (debate, consensus, single, escalate, intake stop), what-if changes that flip the result, invalid and uncited overrides, and deterministic fallbacks when the model throws or returns schema-invalid output.
- **API route and passcode gate:** request validation, changed-facts runs, tamper-proof and expiring cookies, routes blocked before any LLM work, and per-IP rate limiting.

---

## 🧭 Roadmap & future scope

SlotGuard currently runs on a synthetic clinic. The architecture (deterministic tools + debating agents + code-validated verdicts) is designed to plug into real systems.

### Near term: from demo to pilot
- [ ] **Practice-management system integration:** read today's schedule, the waiting list, treatment plans and clinical notes from the clinic's PMS instead of fixtures.
- [ ] **Live insurance eligibility:** replace static plan data with real-time eligibility and benefits checks (such as X12 270/271) for remaining maximums, deductibles and frequency limits.
- [ ] **Lab case tracking:** sync crown, bridge and aligner status directly from dental lab portals.
- [ ] **Human-in-the-loop approval:** one-click "approve and send" for the front desk, with edits fed back as evaluation data.
- [ ] **Persistence and audit trail:** store every run, verdict and override with LangGraph checkpointing for review and compliance.

### Mid term: smarter decisions
- [ ] **Two-way outreach with automatic cascade:** send the SMS or call, wait for a reply, and offer the slot to the backup patient on decline or timeout (handing off to existing messaging and voice tools).
- [ ] **Acceptance-likelihood advocate:** a third advocate that weighs how likely each patient is to say yes and show up, based on history.
- [ ] **Whole-day optimization:** fill several cancellations at once, including chain moves (moving one patient earlier opens a better slot for another).
- [ ] **Per-clinic policy settings:** adjustable scoring weights, override band, benefit window and veto rules from an admin screen.
- [ ] **Analytics dashboard:** revenue recovered, insurance dollars used before expiry, vetoes that prevented wasted chair time.
- [ ] **Multilingual outreach** in the patient's preferred language.

### Long term: production-grade and beyond dentistry
- [ ] **HIPAA-ready deployment:** BAA-covered model hosting, PHI minimization and redaction, encryption, access logs and real authentication (SSO / roles) to replace the demo passcode.
- [ ] **Observability and evals:** tracing for every node, regression evals on recorded scenarios, and drift alerts on override and fallback rates.
- [ ] **Multi-location groups (DSOs):** share waiting lists across nearby offices and providers.
- [ ] **Other appointment-driven specialties:** orthodontics, physiotherapy, dermatology, optometry and veterinary clinics, where safety prerequisites, payer rules and revenue also compete for the same slot.

---

## ⚠️ Disclaimer

SlotGuard is a prototype. All patients, providers, fees, insurance plans and lab cases are **synthetic**. It is not medical, clinical or billing advice, and it is **not HIPAA-compliant as-is**. Production use with real patient data would require the safeguards listed in the roadmap.

<div align="center">
<br />
<img src="docs/logo.svg" alt="" width="32" height="32" />
<br />
<sub><b>SlotGuard</b>: the decision step before outreach.</sub>
</div>
