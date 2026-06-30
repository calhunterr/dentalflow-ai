require("dotenv").config();
const express = require("express");
const cors = require("cors");

const slotsRouter = require("./routes/slots");
const bookingsRouter = require("./routes/bookings");
const referralsRouter = require("./routes/referrals");
const voiceRouter = require("./routes/voice");
const tasksRouter = require("./routes/tasks");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    clinic: process.env.CLINIC_NAME || "DentalFlow AI",
    pmsProvider: process.env.PMS_PROVIDER || "mock",
    voiceProvider: process.env.VOICE_PROVIDER || "mock",
    llmConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
  });
});

app.use("/api/slots", slotsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/referrals", referralsRouter);
app.use("/api/voice", voiceRouter);
app.use("/api/tasks", tasksRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`DentalFlow AI backend listening on http://localhost:${PORT}`);
  console.log(`PMS provider: ${process.env.PMS_PROVIDER || "mock"} | Voice provider: ${process.env.VOICE_PROVIDER || "mock"}`);
});
