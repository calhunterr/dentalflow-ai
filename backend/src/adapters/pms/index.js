// Adapter selector. The rest of the app calls writeAppointment()/checkAvailability()
// on this module and never knows which real PMS (if any) is behind it.
require("dotenv").config();

const mock = require("./mockPmsAdapter");
const openDental = require("./openDentalAdapter");

const provider = (process.env.PMS_PROVIDER || "mock").toLowerCase();

const adapters = {
  mock,
  open_dental: openDental,
};

module.exports = adapters[provider] || mock;
