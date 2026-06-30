require("dotenv").config();
const mock = require("./mockVoiceAdapter");
const twilio = require("./twilioAdapter");
const vapi = require("./vapiAdapter");

const provider = (process.env.VOICE_PROVIDER || "mock").toLowerCase();

const adapters = { mock, twilio, vapi };

module.exports = adapters[provider] || mock;
