const express = require("express");
const store = require("../store");
const { decide } = require("../logic/escalation");
const { bookSlot, listBookings, findNextOpenSlot } = require("../logic/scheduling");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({ bookings: listBookings() });
});

// Online booking: patient picked a procedure + an explicit slot themselves,
// so this mostly just confirms -- the escalation engine still runs in case
// the chosen procedure needs specialist review (e.g. root canal).
router.post("/", async (req, res) => {
  const { patientName, procedure, date, time } = req.body;
  if (!patientName || !procedure || !date || !time) {
    return res.status(400).json({ error: "patientName, procedure, date, and time are required" });
  }

  const verdict = decide({ procedure });
  if (verdict.decision === "escalate") {
    store.addTask({
      title: `${procedure} — ${patientName}`,
      meta: `Online booking request for ${date} ${time}`,
      reason: verdict.reason,
      channel: "online",
    });
    return res.json({ status: "escalated", reason: verdict.reason });
  }

  const result = await bookSlot({ date, time, patientName, procedure, channel: "online" });
  if (!result.ok) return res.status(409).json({ error: result.error });
  res.json({ status: "confirmed", booking: result.booking });
});

router.get("/next-slot", (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  res.json({ date, slot: findNextOpenSlot(date) || null });
});

module.exports = router;
