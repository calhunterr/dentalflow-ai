const express = require("express");
const store = require("../store");
const voice = require("../adapters/voice");
const llm = require("../adapters/llm/claudeAdapter");
const { decide } = require("../logic/escalation");
const { bookSlot, findNextOpenSlot } = require("../logic/scheduling");

const router = express.Router();

async function handleTranscript(transcript) {
  // Prefer Claude-based intent extraction if ANTHROPIC_API_KEY is configured;
  // otherwise fall back to the zero-cost keyword matcher.
  const intent = await llm.extractIntent(transcript);
  const verdict = intent
    ? decide({ procedure: intent.procedure === "Unclear" ? undefined : intent.procedure, text: intent.urgent ? "pain" : "" })
    : decide({ text: transcript });

  if (verdict.decision === "escalate") {
    store.addTask({ title: "Unknown caller", meta: `Call transcript: "${transcript}"`, reason: verdict.reason, channel: "call" });
    return { status: "escalated", reason: verdict.reason };
  }

  const date = new Date().toISOString().slice(0, 10);
  const time = findNextOpenSlot(date);
  if (!time) {
    store.addTask({ title: `Caller — ${verdict.procedure}`, meta: `Call transcript: "${transcript}"`, reason: "no slots available today", channel: "call" });
    return { status: "escalated", reason: "no slots available today" };
  }

  const result = await bookSlot({ date, time, patientName: "Phone caller", procedure: verdict.procedure, channel: "call", meta: { transcript } });
  return { status: "confirmed", booking: result.booking };
}

// Real webhook target for whichever VOICE_PROVIDER is configured (twilio/vapi).
router.post("/webhook", express.urlencoded({ extended: false }), async (req, res) => {
  if (!voice.verifyWebhook(req)) {
    return res.status(403).json({ error: "webhook verification failed" });
  }
  const transcript = voice.extractTranscript(req);
  const outcome = await handleTranscript(transcript);
  res.json(outcome);
});

// Dev-only: simulate a caller without any real telephony.
// POST { "text": "I need to book a cleaning" }
router.post("/simulate", async (req, res) => {
  const transcript = req.body.text || "";
  const outcome = await handleTranscript(transcript);
  res.json(outcome);
});

module.exports = router;
