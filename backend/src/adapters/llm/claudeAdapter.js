// Optional: use Claude to extract intent from messy call transcripts instead
// of (or in addition to) the keyword matcher in logic/escalation.js. Falls
// back to null (caller should use the keyword matcher) if no API key is set,
// so the app runs with zero cost/config out of the box.
require("dotenv").config();

let Anthropic;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!Anthropic) Anthropic = require("@anthropic-ai/sdk");
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

const PROCEDURES = ["Cleaning", "Whitening", "Checkup", "Filling", "Root canal", "Invisalign consult", "Crown", "Extraction", "Unclear"];

/**
 * @param {string} transcript
 * @returns {Promise<{procedure: string, urgent: boolean} | null>} null if no API key configured
 */
async function extractIntent(transcript) {
  const client = getClient();
  if (!client) return null;

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 200,
    system: `Classify a dental patient's phone request. Respond with ONLY compact JSON: {"procedure": one of ${JSON.stringify(PROCEDURES)}, "urgent": boolean}. Use "Unclear" if you can't tell, and set urgent=true for anything suggesting pain, swelling, bleeding, or trauma.`,
    messages: [{ role: "user", content: transcript }],
  });

  const text = msg.content?.[0]?.text || "{}";
  try {
    return JSON.parse(text);
  } catch {
    return { procedure: "Unclear", urgent: false };
  }
}

module.exports = { extractIntent };
