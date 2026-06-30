// Vapi integration stub.
//
// Vapi handles telephony + speech-to-text + text-to-speech + the live call
// loop, and calls your webhook (configured in the Vapi dashboard) with
// structured events as the conversation progresses, including a final
// transcript. Confirm the exact payload shape against your Vapi dashboard /
// current API docs (https://docs.vapi.ai) before going live -- webhook
// formats are versioned and this is a best-effort shape based on their
// "end-of-call-report" / function-call style events.
function verifyWebhook(req) {
  if (!process.env.VAPI_WEBHOOK_SECRET) {
    console.warn("[vapiAdapter] VAPI_WEBHOOK_SECRET not set -- skipping verification (dev only).");
    return true;
  }
  const provided = req.headers["x-vapi-secret"];
  return provided === process.env.VAPI_WEBHOOK_SECRET;
}

function extractTranscript(req) {
  const body = req.body || {};
  // Common shapes seen across Vapi webhook event types -- adjust to match
  // whatever event type you actually subscribe to.
  return (
    body.transcript ||
    body?.message?.transcript ||
    body?.call?.transcript ||
    ""
  );
}

module.exports = { verifyWebhook, extractTranscript, name: "vapi" };
