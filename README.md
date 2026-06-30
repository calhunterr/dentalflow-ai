# DentalFlow AI — starter codebase

A runnable starter implementation of the recommended tech stack from the build plan: one backend that unifies call, online, and eReferral booking intake, plus two React frontends (patient booking widget, staff dashboard).

Everything runs out of the box with mock adapters and zero external accounts. Swap in real credentials when you're ready to go live — no code changes needed, just environment variables.

## What's inside

```
dentalflow-ai-starter/
  backend/                 Node/Express API + booking & escalation logic
    src/
      adapters/
        pms/                Open Dental adapter + mock
        voice/              Twilio + Vapi adapters + mock
        llm/                Claude adapter (optional, falls back to keyword matching)
      logic/
        escalation.js        Decides auto-book vs. staff escalation (ported from the demo)
        scheduling.js         Slot lookup + booking + PMS write
      routes/                 /api/slots, /api/bookings, /api/referrals, /api/voice, /api/tasks
      store.js               Zero-dependency JSON-file persistence (dentalflow-data.json)
      server.js
  frontend/
    booking-widget/          Patient-facing React booking form (port 5173)
    staff-dashboard/         Staff console: confirmed bookings + task queue (port 5174)
```

Persistence is a plain JSON file (`backend/dentalflow-data.json`), not a database — this keeps the starter runnable on any machine with no native build tools or DB server required. Swap in Postgres later if you need multi-user concurrency or reporting.

## Running it locally

You'll need Node.js 18+ installed.

**1. Backend**

```
cd backend
npm install
npm start
```

Runs on `http://localhost:4000`. Check `http://localhost:4000/api/health` — it reports which adapters are active.

**2. Booking widget** (separate terminal)

```
cd frontend/booking-widget
npm install
npm run dev
```

Opens on `http://localhost:5173`, proxies `/api` calls to the backend.

**3. Staff dashboard** (separate terminal)

```
cd frontend/staff-dashboard
npm install
npm run dev
```

Opens on `http://localhost:5174`. Polls bookings and the open task queue every 5 seconds; "Mark resolved" clears an item from the queue.

With all three running: book something in the widget (try "Cleaning" for an auto-confirm, or "Root canal" to see it land in the staff queue instead), then watch it appear in the dashboard.

You can also exercise the call channel without a phone line:

```
curl -X POST http://localhost:4000/api/voice/simulate \
  -H "Content-Type: application/json" \
  -d '{"transcript":"Hi, I need to book a cleaning"}'
```

## Going live: swapping in real providers

Copy `backend/.env.example` to `backend/.env` and fill in only the providers you're ready to turn on — everything defaults to a mock adapter, so you can light these up one at a time.

| Layer | Env var | What to set |
|---|---|---|
| PMS | `PMS_PROVIDER=open_dental` | `OPEN_DENTAL_DEV_KEY`, `OPEN_DENTAL_CUSTOMER_KEY`, `OPEN_DENTAL_BASE_URL` |
| Telephony | `VOICE_PROVIDER=twilio` | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` |
| Voice AI | `VOICE_PROVIDER=vapi` | `VAPI_SECRET` (validates the webhook signature) |
| Intent extraction | — | `ANTHROPIC_API_KEY` (enables Claude-based intent parsing; without it, the keyword matcher in `escalation.js` is used) |

A few notes carried over from the build plan:

- **Open Dental** was chosen as the first PMS target because its API is the most accessible to integrate directly, without the enrollment fees Eaglesoft's Patterson Innovation Connection requires. `adapters/pms/openDentalAdapter.js` is wired to Open Dental's REST API shape — you'll just need a dev/customer API key pair from the practice's Open Dental admin.
- **Twilio** handles the phone line and call recording; it has no AI of its own, which is why **Vapi** (or Retell, as an alternative — not yet stubbed here) sits on top of it for the actual conversation. Confirm whichever voice AI vendor you pick offers a healthcare BAA before sending real patient calls through it — not all of them do.
- Every adapter throws a clear "not configured" error if you select a real provider without setting its keys, rather than failing silently.
- This starter has no auth on the staff dashboard or its API routes — add authentication before exposing it beyond local development.

## Escalation logic

Centralized in `backend/src/logic/escalation.js` and shared by all three intake channels (booking, referral, voice), so a "this needs a human" decision is made the same way regardless of how the request came in:

- Emergency language → escalate immediately.
- Root canal, crown, or extraction → escalate for clinician/specialist scheduling.
- Anything not recognized as a known procedure → escalate as unclear intent.
- Otherwise → auto-book the next open slot and sync to the PMS.

This mirrors the rules from the original `dental_booking_engine_demo.html` prototype, now reused server-side instead of duplicated per channel.
