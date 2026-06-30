// Default adapter: no real PMS. Just logs, so the rest of the system behaves
// exactly as if a sync happened. Good for local dev and demos.
async function writeAppointment(booking) {
  console.log(`[mockPmsAdapter] would write to PMS: #${booking.id} ${booking.procedure} for ${booking.patient_name} at ${booking.date} ${booking.time}`);
  return { ok: true, pmsId: `MOCK-${booking.id}` };
}

async function checkAvailability(_date) {
  // Mock adapter defers entirely to the local slots table (see logic/scheduling.js),
  // so there's nothing to reconcile here.
  return null;
}

module.exports = { writeAppointment, checkAvailability };
