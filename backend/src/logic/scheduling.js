const store = require("../store");
const pms = require("../adapters/pms");

function getAvailableSlots(date) {
  return store.getAvailableSlots(date);
}

function findNextOpenSlot(date) {
  return store.findNextOpenSlot(date);
}

async function bookSlot({ date, time, patientName, procedure, channel, meta }) {
  const taken = store.takeSlot(date, time);
  if (!taken) {
    return { ok: false, error: "slot_unavailable" };
  }

  const booking = store.addBooking({ patientName, procedure, channel, date, time, meta });

  // Write through to the practice management system. This is the one call
  // that changes behavior entirely based on which adapter is configured.
  try {
    await pms.writeAppointment(booking);
    store.markPmsSynced(booking.id);
  } catch (err) {
    // Booking still stands locally even if the PMS write fails -- staff
    // dashboard should surface sync failures, not silently drop the booking.
    console.error("PMS sync failed for booking", booking.id, err.message);
  }

  return { ok: true, booking };
}

function listBookings() {
  return store.listBookings();
}

module.exports = { getAvailableSlots, findNextOpenSlot, bookSlot, listBookings };
