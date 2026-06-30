// Kept for compatibility with the npm `seed` script. Seeding now happens
// automatically (see store.ensureSlotsForDate), so this just triggers it
// explicitly for today's date when run directly.
const store = require("./store");

function seed(date) {
  store.ensureSlotsForDate(date);
  console.log(`Seeded slots for ${date}`);
}

if (require.main === module) {
  const today = new Date().toISOString().slice(0, 10);
  seed(today);
}

module.exports = { seed };
