// Real Open Dental integration stub.
//
// Open Dental exposes a REST-ish API documented at
// https://www.opendental.com/site/apiconnect.html -- you'll need a developer
// key (per-app) and a customer key (per-practice) before any of this works.
// Fill in OPEN_DENTAL_* in .env and set PMS_PROVIDER=open_dental to activate.
//
// This file intentionally keeps the request shape generic (it has not been
// run against a live Open Dental instance) -- treat the endpoint path and
// payload shape below as a starting point to confirm against the real API
// docs / your practice's API console before going live.
const axios = require("axios");

const BASE_URL = process.env.OPEN_DENTAL_API_BASE_URL || "https://api.opendental.com/api/v1";

function client() {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: `ODFHIR ${process.env.OPEN_DENTAL_DEVELOPER_KEY}/${process.env.OPEN_DENTAL_CUSTOMER_KEY}`,
      "Content-Type": "application/json",
    },
    timeout: 10000,
  });
}

async function writeAppointment(booking) {
  if (!process.env.OPEN_DENTAL_DEVELOPER_KEY || !process.env.OPEN_DENTAL_CUSTOMER_KEY) {
    throw new Error("Open Dental keys not configured -- set OPEN_DENTAL_DEVELOPER_KEY / OPEN_DENTAL_CUSTOMER_KEY in .env, or switch PMS_PROVIDER back to 'mock'.");
  }
  const payload = {
    PatName: booking.patient_name,
    ProcDescript: booking.procedure,
    AptDateTime: `${booking.date} ${booking.time}`,
    Note: `Booked via DentalFlow AI (${booking.channel})`,
  };
  const res = await client().post("/appointments", payload);
  return res.data;
}

async function checkAvailability(date) {
  const res = await client().get("/appointments/Slots", { params: { date } });
  return res.data;
}

module.exports = { writeAppointment, checkAvailability };
