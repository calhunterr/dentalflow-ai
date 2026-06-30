const express = require("express");
const { getAvailableSlots } = require("../logic/scheduling");

const router = express.Router();

router.get("/", (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  res.json({ date, slots: getAvailableSlots(date) });
});

module.exports = router;
