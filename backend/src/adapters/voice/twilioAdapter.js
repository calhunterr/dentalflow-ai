// Twilio Voice integration stub.
//
// Real flow: Twilio receives the call on your number, hits your webhook URL
// (configured in the Twilio console) with call metadata. For actual speech
// understanding you still need either Twilio's <Gather>/ConversationRelay
// or a third-party voice-AI layer (see vapiAdapter.js) sitting between the
// raw call and this backend -- Twilio alone does not transcribe/understand
// speech.
//
// Docs: https://www.twilio.com/docs/voice
const twilio = require("twilio");

function verifyWebhook(req) {
  if (!process.env.TWILIO_AUTH_TOKEN) {
    console.warn("[twilioAdapter] TWILIO_AUTH_TOKEN not set -- skipping signature verification (dev only).");
    return true;
  }
  const signature = req.headers["x-twilio-signature"];
  const url = `${req.protocol}://${req.get("host")}${req.originalUrl}`;
  return twilio.validateRequest(process.env.TWILIO_AUTH_TOKEN, signature, url, req.body);
}

// Twilio's native webhook payload doesn't include a transcript by itself --
// this assumes you're using <Gather input="speech"> and reading SpeechResult,
// or that ConversationRelay/a voice-AI layer has already populated req.body.text.
function extractTranscript(req) {
  return req.body.SpeechResult || req.body.text || "";
}

// Helper for replying with TwiML if you wire this up to a live Twilio number.
function twimlSay(message) {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();
  response.say(message);
  return response.toString();
}

module.exports = { verifyWebhook, extractTranscript, twimlSay, name: "twilio" };
