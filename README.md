# BrightSmile Dental — AI Support & Booking Agent

A full-stack Next.js (App Router) customer support and appointment-booking web application powered by **Google Gemini (`gemini-2.5-flash`)**, the **Vercel AI SDK**, and **Neon Postgres + Drizzle ORM**.

Customers interact with a streaming chat widget where the AI receptionist answers clinic questions from seeded business documents and performs real database actions via Zod-validated tools—while staff monitor bookings, conversations, support tickets, escalations, and tool-call telemetry in a password-protected `/admin` dashboard.

**Live Demo:** `[Live Demo Link Placeholder — e.g. https://brightsmile-agent.vercel.app]`

---

## Screenshots

- **Customer Streaming Chat & Agent Action Chips:** `[Screenshot Placeholder — docs/screenshots/chat-widget.png]`
- **Admin Dashboard (Bookings, Escalations & Tool Telemetry):** `[Screenshot Placeholder — docs/screenshots/admin-dashboard.png]`

---

## Architecture & Agent Loop

The `/api/chat` route runs a bounded multi-step tool loop (capped at **6 steps** via `stopWhen: isStepCount(6)`) using `streamText`, `convertToModelMessages`, `toUIMessageStream`, and `createUIMessageStreamResponse`.

```text
User Browser (useChat + DefaultChatTransport)
        │
        ▼  POST /api/chat (Zod validation + 20 msg/day IP rate limit)
┌───────────────────────────────────────────────────────────────────┐
│ Next.js Route Handler (/api/chat)                                 │
│  1. Persist user message in Neon Postgres                         │
│  2. Stream Gemini 2.5 Flash (stopWhen: isStepCount(6))            │
│     ├── searchKnowledgeBase(query)    -> Postgres FTS + ILIKE     │
│     ├── checkAvailability(date)       -> Open slots query         │
│     ├── bookAppointment(name,email,slot) -> Atomic slot lock      │
│     ├── lookupBooking(email)          -> Patient booking lookup   │
│     ├── createSupportTicket(summary)  -> Staff ticket creation    │
│     └── escalateToHuman(reason)       -> Flags conversation       │
│  3. Log every tool call (inputs, outputs, durationMs) to Postgres │
│  4. Persist final assistant UIMessage parts on stream completion  │
└───────────────────────────────────────────────────────────────────┘
        │
        ▼  Server-Sent Events (UI Message Stream)
Chat UI renders streaming text + live "Agent Action" chips
```

### Tools Overview

| Tool | Purpose | Validation & Safety |
| --- | --- | --- |
| `searchKnowledgeBase` | Searches seeded FAQ, pricing, insurance, and policy documents via Postgres full-text search | Zod query validation; retrieved text wrapped in `<knowledge_document>` data-only tags |
| `checkAvailability` | Returns open appointment slots for a `YYYY-MM-DD` date | Rejects past dates, Sundays, and dates >90 days out |
| `bookAppointment` | Reserves a slot and creates a confirmed booking reference (`BS-XXXXXX`) | Atomic `UPDATE ... WHERE is_booked = false` + unique `slot_id` constraint prevents double-booking |
| `lookupBooking` | Finds existing bookings by patient email | Case-insensitive lookup returning only non-internal fields |
| `createSupportTicket` | Creates an open ticket (`TKT-XXXXXX`) for issues the agent cannot resolve | Zod summary & priority validation |
| `escalateToHuman` | Flags a conversation (`escalated = true`) for front-desk follow-up | Persisted immediately for `/admin` triage |

---

## Features

- **Streaming Chat UI:** Token-by-token streaming, typing indicator, clickable starter prompts, stop-generation control, and expandable **Agent Action** chips showing tool inputs/outputs.
- **Protected Admin Dashboard (`/admin`):** Password-protected (`ADMIN_PASSWORD` + signed `HttpOnly` cookie) dashboard with KPI summary cards, Bookings table, Conversations & Escalations viewer with transcripts, Support Ticket status management, and a Tool Call telemetry log with latency (`ms`).
- **Security & Guardrails:**
  - Prompt-injection boundary: system prompt and `<knowledge_document>` delimiters treat user text and retrieved documents strictly as untrusted data.
  - Rate limiting: 20 messages per IP per day via **Upstash Redis** (with automatic **Neon Postgres** fallback storing HMAC-hashed IP keys).
  - Input validation: 1,500-character message limit, Zod schemas on every API payload and tool input, and friendly handling of Gemini quota/API errors.
- **Responsive & Accessible:** Dark/light mode toggle (`next-themes`) and responsive layout for desktop and mobile.
- **Automated Tests:** Vitest suite covering all 6 tools, double-booking concurrency protection, Zod validation, auth cookies, and multi-step `streamText` execution with a mocked language model.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, shadcn/ui-style components, Lucide icons
- **AI & Streaming:** Vercel AI SDK (`ai`, `@ai-sdk/react`, `@ai-sdk/google`) with `gemini-2.5-flash`
- **Database & ORM:** Neon Serverless Postgres + Drizzle ORM & Drizzle Kit migrations
- **Validation:** Zod
- **Rate Limiting:** Upstash Redis (`@upstash/ratelimit`) with Postgres fallback
- **Testing:** Vitest

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:

- `GEMINI_API_KEY`: Free-tier API key from Google AI Studio
- `DATABASE_URL`: Neon Postgres connection string
- `ADMIN_PASSWORD`: Password for accessing `/admin`

Optional variables:

- `GEMINI_MODEL`: Defaults to `gemini-2.5-flash`
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`: For Redis-backed rate limiting (falls back to Postgres `rate_limits` automatically when omitted)

### 3. Run Database Migrations & Seed Demo Data

```bash
npm run db:migrate
npm run seed
```

### 4. Start the Development Server

```bash
npm run dev
```

Open `http://localhost:3000` for the chat interface and `http://localhost:3000/admin` for the admin dashboard.

### 5. Run Tests & Checks

```bash
npm test
npm run lint
npm run build
```

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project in the Vercel dashboard (Framework Preset: **Next.js**).
3. Add the environment variables (`GEMINI_API_KEY`, `DATABASE_URL`, `ADMIN_PASSWORD`, and optional `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) in **Project Settings → Environment Variables**.
4. Ensure your Neon production database has migrations applied and demo data seeded:
   ```bash
   npm run db:migrate
   npm run seed
   ```
5. Deploy from Vercel (or `vercel --prod`).
