# IVR Call Forwarding & Logging System

A production-ready inbound call routing system built on **Express.js + TypeScript + MongoDB**, integrated with the **Twilio Voice API**. When someone calls company number, an automated menu greets them, routes their call to a live agent (press 1) or records a voicemail (press 2), and logs the entire interaction to a database. A live React dashboard lets you watch calls come in and play back voicemails.

---

loom video link: https://www.loom.com/share/b7e3dbba9ba44d4dbad24c85567d125f

*Loading mongodb's website failed in the demo video however this is how it look like afterwards. Notice the timestamp of newly created call logs*
![MongoDB](img/db.png)

*I also forgot to show the swagger api documentation*
![Swagger Documentation](img/swagger.png)

---

## Table of Contents

1. [What This System Does](#1-what-this-system-does)
2. [How a Call Flows Through the System](#2-how-a-call-flows-through-the-system)
3. [Project Structure](#3-project-structure)
4. [Technology Stack](#4-technology-stack)
5. [The Database](#5-the-database)
6. [The Backend API](#6-the-backend-api)
7. [The Frontend Dashboard](#7-the-frontend-dashboard)
8. [Key Concepts Explained](#8-key-concepts-explained)
9. [Local Setup & Running](#9-local-setup--running)
10. [Environment Variables Reference](#10-environment-variables-reference)
11. [Deployment](#11-deployment)

---

## 1. What This System Does

**The problem it solves:** A company has one phone number. When customers call, someone needs to handle the call — either transfer it to a staff member or let the caller leave a message. Every call also needs to be recorded for accountability and review.

**What this system provides:**

- An **IVR (Interactive Voice Response)** menu — the automated voice that says *"Press 1 to be connected, press 2 to leave a voicemail."*
- **Call forwarding** — bridges the caller directly to a real phone when they press 1.
- **Voicemail recording** — captures an audio message when they press 2, stores it on Twilio's servers, and saves the link in the database.
- **Call logging** — every call (regardless of outcome) gets a database record with its status, duration, what the caller chose, and a link to any voicemail.
- **A live dashboard** — a React web page that polls the database every 5 seconds and shows a real-time table of all calls with coloured status badges and inline audio playback for voicemails.

---

## 2. How a Call Flows Through the System

This is the most important thing to understand. **Twilio sits in the middle** — it owns the phone number and handles the actual telephony. server just sends Twilio instructions in XML.

```
Caller's Phone
      │
      │  dials Twilio number
      ▼
  ┌────────┐
  │ TWILIO │  ◄── owns the phone number, handles audio, DTMF tones
  └───┬────┘
      │
      │  HTTP POST (webhook) to server
      ▼
┌──────────────────────────────────┐
│         Express Server           │
│                                  │
│  POST /api/ivr/welcome           │  ← Twilio hits this first
│    • Creates DB record           │
│    • Returns <Gather> TwiML XML  │  → Twilio reads the menu to the caller
│                                  │
│  POST /api/ivr/menu              │  ← Twilio hits this after caller presses a key
│    • Reads the digit pressed     │
│    • Updates DB                  │
│    • Returns <Dial> or <Record>  │  → Twilio either bridges the call or starts recording
│                                  │
│  POST /api/ivr/recording-complete│  ← Twilio hits this when caller stops recording
│    • Saves voicemail URL to DB   │
│    • Returns <Hangup> TwiML      │
│                                  │
│  POST /api/ivr/status-callback   │  ← Twilio hits this at every call state change
│    • Updates status + duration   │
│    • Returns empty <Response/>   │
└──────────────────────────────────┘
      │
      │  polling every 5 seconds
      ▼
┌─────────────────────┐
│   React Dashboard   │  → GET /api/calls → shows table of all calls
└─────────────────────┘
```

### Step-by-step walkthrough of a real call

**Scenario A — caller presses 1 (forwarding):**

1. Customer dials Twilio number.
2. Twilio POSTs to `POST /api/ivr/welcome`. server creates a DB record with status `ringing` and returns TwiML containing a `<Gather>` — this tells Twilio to play a message and wait for a keypress.
3. Twilio plays *"Press 1 for forwarding, press 2 for voicemail"* to the caller.
4. Caller presses **1**. Twilio POSTs the digit to `POST /api/ivr/menu`.
5. server updates `menuSelection = '1'` in the DB and returns TwiML containing `<Dial>+1XXXXXXXXXX</Dial>`.
6. Twilio calls personal phone and bridges the two callers together.
7. When the call ends, Twilio POSTs to `POST /api/ivr/status-callback` with `CallStatus=completed` and `CallDuration=45`. server saves those to the DB.
8. The dashboard refreshes and shows the call as a green **completed** row.

**Scenario B — caller presses 2 (voicemail):**

1–3. Same as above.
4. Caller presses **2**. Twilio POSTs to `POST /api/ivr/menu`.
5. server returns TwiML containing `<Record>` — Twilio plays a beep and starts recording.
6. Caller speaks, then presses **#** (or the 2-minute limit is hit).
7. Twilio POSTs to `POST /api/ivr/recording-complete` with a URL pointing to the `.mp3` file on Twilio's servers. server saves the URL and duration to the DB.
8. Twilio plays a confirmation message and hangs up.
9. The dashboard shows the call with an audio player in the voicemail column.

---

## 3. Project Structure

```
TuringTech/
├── server/                     ← Express.js backend (TypeScript)
│   ├── src/
│   │   ├── index.ts            ← Entry point: connects DB, starts HTTP server
│   │   ├── app.ts              ← Express app setup (middleware, routes, Swagger)
│   │   ├── config/
│   │   │   ├── db.ts           ← MongoDB connection via Mongoose
│   │   │   └── swagger.ts      ← OpenAPI spec builder
│   │   ├── models/
│   │   │   └── CallLog.model.ts ← The single Mongoose schema for call records
│   │   └── routes/
│   │       ├── ivr.routes.ts   ← All four Twilio webhook endpoints (returns XML)
│   │       └── calls.routes.ts ← REST endpoint for the dashboard (returns JSON)
│   ├── .env.example            ← Template for required environment variables
│   ├── package.json
│   └── tsconfig.json
│
├── client/                     ← React frontend (TypeScript + Vite)
│   ├── src/
│   │   ├── App.tsx             ← The entire dashboard in one component
│   │   └── App.css             ← Dark-theme styles, badges, table, audio player
│   └── .env.example
│
├── initial_plan.md             ← Technical specification document
└── requirements.md             ← Original hiring task brief
```

---

## 4. Technology Stack

| Layer | Technology | Why |
|---|---|---|
| Runtime | **Node.js** | JavaScript on the server |
| Language | **TypeScript** | Type safety catches mistakes at compile time, not in production |
| Web framework | **Express.js** | Minimal and flexible — good fit for a webhook-heavy server |
| Database | **MongoDB** via **Mongoose** | Schema-flexible document store; Mongoose adds typed models and validation |
| Telephony | **Twilio Voice API + TwiML** | Twilio owns the phone number; TwiML is the XML language you use to instruct it |
| API docs | **Swagger (OpenAPI 3.0)** | Auto-generated docs at `/api-docs` |
| Frontend | **React + Vite** | Fast dev server, single-page app for the dashboard |
| Tunneling (dev) | **ngrok** | Exposes local `localhost:3000` to the public internet so Twilio can reach it |

---

## 5. The Database

There is **one collection** in MongoDB, called `calls`. Each document represents one phone call.

### Schema fields

| Field | Type | Description |
|---|---|---|
| `twilioCallSid` | `String` (unique, indexed) | Twilio's unique ID for the call — looks like `CA3f...`. Every webhook from Twilio includes this, so you can find the right DB record to update. |
| `fromNumber` | `String` | The caller's phone number in E.164 format, e.g. `+12025550143` |
| `toNumber` | `String` | Twilio number that was called |
| `direction` | `String` | Always `'inbound'` — this system only handles incoming calls |
| `status` | `String` (enum) | Current state of the call. One of: `queued`, `ringing`, `in-progress`, `completed`, `failed`, `busy`, `no-answer`, `canceled`. Updated by the status callback. |
| `duration` | `Number` | Total call duration in seconds. Set by the status callback when the call ends. |
| `menuSelection` | `String \| null` | Which key the caller pressed: `'1'`, `'2'`, or `'timeout'` if they didn't press anything. Null until the caller interacts. |
| `voicemailUrl` | `String \| null` | Full URL of the `.mp3` recording hosted on Twilio's servers. Only set if caller pressed 2. |
| `voicemailDuration` | `Number \| null` | Length of the voicemail in seconds. |
| `errorMessage` | `String \| null` | Populated if something goes wrong during the call. |
| `createdAt` | `Date` | Auto-set by Mongoose when the document is first created. |
| `updatedAt` | `Date` | Auto-updated by Mongoose every time the document changes. |

### Why `twilioCallSid` is so important

Every Twilio webhook POST contains a `CallSid` field. This is how the server knows *which call* to update. When the `/welcome` webhook fires, the server creates a new document. Every subsequent webhook (`/menu`, `/recording-complete`, `/status-callback`) does a `findOneAndUpdate({ twilioCallSid: CallSid }, { ... })` to update that same document.

---

## 6. The Backend API

### IVR Webhooks — `POST /api/ivr/*`

These endpoints are **not called by humans** — they are called by Twilio's servers automatically during a live call. They must return `Content-Type: application/xml` with valid TwiML.

#### `POST /api/ivr/welcome`
- **When:** The very first moment an inbound call hits number.
- **Input from Twilio:** `CallSid`, `From`, `To`
- **What it does:** Creates the initial DB record. Returns a `<Gather>` TwiML block that plays the menu prompt and waits up to 10 seconds for a keypress.
- **TwiML returned:**
  ```xml
  <Response>
    <Gather numDigits="1" action="/api/ivr/menu" method="POST" timeout="10">
      <Say>Thank you for calling...</Say>
    </Gather>
    <Say>We did not detect an entry. Goodbye.</Say>
    <Hangup/>
  </Response>
  ```
  The fallback `<Say>` + `<Hangup/>` after `<Gather>` fires only if the caller doesn't press anything within 10 seconds.

#### `POST /api/ivr/menu`
- **When:** After the caller presses a key (or `<Gather>` times out).
- **Input from Twilio:** `CallSid`, `Digits`
- **What it does:** Updates `menuSelection` in DB, then branches:
  - `Digits = '1'` → returns `<Dial>` with the forwarding number from `FORWARD_TARGET_PHONE_NUMBER`
  - `Digits = '2'` → returns `<Record>` to capture a voicemail
  - anything else → returns `<Redirect>` back to `/welcome` for another chance

#### `POST /api/ivr/recording-complete`
- **When:** Twilio finishes recording (caller pressed `#` or hit the 2-minute limit).
- **Input from Twilio:** `CallSid`, `RecordingUrl`, `RecordingDuration`
- **What it does:** Saves the voicemail URL and duration to the DB. Returns a thank-you message and `<Hangup/>`.

#### `POST /api/ivr/status-callback`
- **When:** Fires asynchronously at every call state change (ringing, answered, completed, etc.).
- **Input from Twilio:** `CallSid`, `CallStatus`, `CallDuration`
- **What it does:** Updates `status` and `duration` in the DB. Returns an empty `<Response/>` (Twilio requires a 200 OK with valid XML).

---

### REST API — `GET /api/calls`

This endpoint is called by the React dashboard (and can be used directly by any HTTP client).

- **URL:** `GET /api/calls`
- **Query params:**
  - `page` (default: `1`) — which page of results
  - `limit` (default: `50`, max: `100`) — how many records per page
- **Returns:** JSON with `{ data, total, page, limit }`
- **Sorted:** newest calls first (`createdAt` descending)
- **Docs:** Interactive Swagger UI at `http://localhost:3000/api-docs`

---

## 7. The Frontend Dashboard

A single React component (`App.tsx`) that does everything:

### What it shows

- **4 metric cards** at the top: Total Calls, Completed, Voicemails Left, Active Now
- **A table** with one row per call showing: timestamp, caller number, status badge, duration, menu choice, and voicemail player

### How it gets data

```
useEffect → setInterval(fetchCalls, 5000)
         → fetch('/api/calls?limit=100')
         → setCalls(data)
         → React re-renders the table
```

Every 5 seconds, the component fetches the full call list and re-renders. If the API is unreachable, an error banner appears but the last-known data stays visible.

### Status badge colours

| Status | Colour | Meaning |
|---|---|---|
| `completed` | Green | Call ended normally |
| `ringing`, `in-progress` | Amber | Call is live right now |
| `failed`, `busy`, `no-answer`, `canceled` | Red | Call did not connect or ended abnormally |

### Voicemail playback

When a call has a `voicemailUrl`, the table row renders a native HTML5 `<audio>` element:

```html
<audio controls preload="none" src="https://api.twilio.com/.../recording.mp3">
```

`preload="none"` means the browser does **not** auto-download every audio file when the page loads — it only fetches the audio when the user actually clicks play.

---

## 8. Key Concepts Explained

### What is TwiML?

TwiML (Twilio Markup Language) is just XML. When Twilio calls webhook, it reads the XML server returns and executes it — like a script for a phone call. Key verbs:

| Verb | What it does |
|---|---|
| `<Say>` | Text-to-speech — reads text aloud to the caller |
| `<Gather>` | Waits for DTMF keypresses (the tones when you press phone keys) |
| `<Dial>` | Calls another number and bridges it to the current caller |
| `<Record>` | Starts recording the caller's voice |
| `<Hangup>` | Ends the call |
| `<Redirect>` | Sends Twilio to a different webhook URL |

### What is a webhook?

A webhook is an HTTP request that an external service (Twilio) sends to *your* server when something happens. You don't call Twilio — Twilio calls you. server just needs to be reachable on the public internet (which is why ngrok is needed in development).

### Why ngrok?

Your development server runs on `localhost:3000` — only machine can reach it. Twilio is in a data centre somewhere and cannot reach `localhost`. ngrok creates a secure tunnel: it gives you a public URL like `https://abc123.ngrok-free.app` that forwards all traffic to local port. Twilio sends webhooks to that public URL, ngrok forwards them to machine.

### Why is `FORWARD_TARGET_PHONE_NUMBER` in the environment?

Hard-coding a phone number in source code is a bad practice — it means changing the forwarding number requires a code change and redeployment. Storing it in an environment variable means you can change it in hosting dashboard without touching any code.

### What is the Twilio Trial Account limitation?

Twilio's free trial restricts outbound calls (including forwarded calls) to **Verified Caller IDs**. This means the number you set as `FORWARD_TARGET_PHONE_NUMBER` must first be manually verified in the Twilio Console. Real paid accounts can call any number.

---

## 9. Local Setup & Running

### Prerequisites

- Node.js 18+
- A MongoDB database (MongoDB Atlas free tier works)
- A Twilio account (free trial is fine)
- ngrok installed

### Step 1 — Install dependencies

```bash
# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### Step 2 — Configure environment

```bash
cd server
cp .env.example .env
# Edit .env and fill in MONGO_URI, TWILIO_*, FORWARD_TARGET_PHONE_NUMBER
```

### Step 3 — Start the servers

```bash
# Terminal 1 — Backend (watches for file changes)
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

### Step 4 — Expose backend with ngrok

```bash
# Terminal 3
ngrok http 3000
# Copy the https://xxxxx.ngrok-free.app URL
```

### Step 5 — Wire Twilio to ngrok

In the Twilio Console:
1. Go to **Phone Numbers → Active Numbers → number**
2. Under **Voice & Fax → A Call Comes In**, set the webhook to:
   ```
   https://xxxxx.ngrok-free.app/api/ivr/welcome
   ```
3. Method: **HTTP POST** → Save

### Step 6 — Test

Call Twilio number. Watch the server logs. Open `http://localhost:5173` to see the call appear in the dashboard.

---

## 10. Environment Variables Reference

All variables live in `server/.env` (copy from `server/.env.example`).

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default: 3000) | Port the Express server listens on |
| `NODE_ENV` | No | `development` or `production` |
| `MONGO_URI` | **Yes** | Full MongoDB connection string, e.g. `mongodb+srv://user:pass@cluster.../ivr` |
| `FORWARD_TARGET_PHONE_NUMBER` | **Yes** | E.164 number calls are bridged to when caller presses 1, e.g. `+12025550143` |
| `TWILIO_ACCOUNT_SID` | Yes (future use) | Twilio Account SID (`ACxxx...`) — from the Twilio Console dashboard |
| `TWILIO_AUTH_TOKEN` | Yes (future use) | Twilio Auth Token — used to validate that incoming webhooks are genuinely from Twilio |
| `TWILIO_PHONE_NUMBER` | Yes (future use) | Twilio phone number in E.164 format |
| `CORS_ORIGIN` | No (default: `*`) | In production, set this to frontend's domain to restrict API access |

> **Note on `TWILIO_ACCOUNT_SID` / `AUTH_TOKEN`:** The current implementation does not yet verify Twilio's webhook signature. Adding that check (using `twilio.validateRequest()`) is the recommended next step before deploying to production — it prevents anyone who discovers webhook URL from sending fake call data to server.

---