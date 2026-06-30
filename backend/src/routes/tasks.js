const express = require("express");
const store = require("../store");

const router = express.Router();

router.get("/", (req, res) => {
  const status = req.query.status || "open";
  res.json({ tasks: store.listTasks(status) });
});

router.post("/:id/resolve", (req, res) => {
  store.resolveTask(req.params.id);
  res.json({ status: "resolved" });
});

module.exports = router;
