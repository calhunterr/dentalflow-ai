// No real telephony. Use POST /api/voice/simulate with { text } to pretend a
// caller said something, and watch it flow through the same escalation logic
// a real call would.
function verifyWebhook(_req) {
  return true;
}

function extractTranscript(req) {
  return req.body.text || "";
}

module.exports = { verifyWebhook, extractTranscript, name: "mock" };
