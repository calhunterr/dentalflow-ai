// Zero-dependency persistence layer: a JSON file acting as a tiny database.
// This is intentionally simple so the whole project runs with nothing but
// `npm install && npm start` -- no native build step, no external DB server.
// Swap this module for a real Postgres client when you're ready to go to
// production; nothing outside this file knows or cares how data is stored.
const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "..", "dentalflow-data.json");

function load() {
  if (!fs.existsSync(DATA_FILE)) {
    return { slots: [], bookings: [], taskQueue: [], nextId: 1 };
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

let state = load();

function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
}

function nextId() {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

const TIMES = ["09:00", "09:40", "10:20", "11:00", "13:30", "14:10"];

function ensureSlotsForDate(date) {
  const existing = state.slots.some((s) => s.date === date);
  if (existing) return;
  for (const time of TIMES) {
    state.slots.push({ id: nextId(), date, time, taken: false });
  }
  save();
}

function getAvailableSlots(date) {
  ensureSlotsForDate(date);
  return state.slots.filter((s) => s.date === date && !s.taken).map((s) => s.time).sort();
}

function findNextOpenSlot(date) {
  return getAvailableSlots(date)[0];
}

function takeSlot(date, time) {
  const slot = state.slots.find((s) => s.date === date && s.time === time && !s.taken);
  if (!slot) return false;
  slot.taken = true;
  save();
  return true;
}

function addBooking({ patientName, procedure, channel, date, time, meta }) {
  const booking = {
    id: nextId(),
    patient_name: patientName,
    procedure,
    channel,
    date,
    time,
    meta: meta || {},
    pms_synced: false,
    created_at: new Date().toISOString(),
  };
  state.bookings.unshift(booking);
  save();
  return booking;
}

function markPmsSynced(id) {
  const b = state.bookings.find((x) => x.id === id);
  if (b) {
    b.pms_synced = true;
    save();
  }
}

function listBookings() {
  return state.bookings;
}

function addTask({ title, meta, reason, channel }) {
  const task = {
    id: nextId(),
    title,
    meta: meta || "",
    reason,
    channel,
    status: "open",
    created_at: new Date().toISOString(),
  };
  state.taskQueue.unshift(task);
  save();
  return task;
}

function listTasks(status = "open") {
  return state.taskQueue.filter((t) => t.status === status);
}

function resolveTask(id) {
  const t = state.taskQueue.find((x) => x.id === Number(id));
  if (t) {
    t.status = "resolved";
    save();
  }
  return t;
}

module.exports = {
  ensureSlotsForDate,
  getAvailableSlots,
  findNextOpenSlot,
  takeSlot,
  addBooking,
  markPmsSynced,
  listBookings,
  addTask,
  listTasks,
  resolveTask,
};
