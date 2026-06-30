const express = require("express");
const store = require("../store");
const { decide } = require("../logic/escalation");
const { bookSlot, findNextOpenSlot } = require("../logic/scheduling");

const router = express.Router();

router.post("/", async (req, res) => {
  const { patientName, referringDoctor, procedure, priority } = req.body;
  if (!patientName || !procedure) {
    return res.status(400).json({ error: "patientName and procedure are required" });
  }

  const verdict = decide({ procedure, priority });
  const meta = `Referred by ${referringDoctor || "unknown referrer"}`;

  if (verdict.decision === "escalate") {
    store.addTask({ title: `${procedure} — ${patientName}`, meta, reason: verdict.reason, channel: "referral" });
    return res.json({ status: "escalated", reason: verdict.reason });
  }

  const date = new Date().toISOString().slice(0, 10);
  const time = findNextOpenSlot(date);
  if (!time) {
    store.addTask({ title: `${procedure} — ${patientName}`, meta, reason: "no slots available today", channel: "referral" });
    return res.json({ status: "escalated", reason: "no slots available today" });
  }

  const result = await bookSlot({ date, time, patientName, procedure, channel: "referral", meta: { referringDoctor } });
  res.json({ status: "confirmed", booking: result.booking });
});

module.exports = router;
