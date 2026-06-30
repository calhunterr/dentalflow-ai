import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "/api";
const PROCEDURES = ["Cleaning", "Whitening", "Checkup", "Filling", "Invisalign consult"];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function App() {
  const [procedure, setProcedure] = useState(PROCEDURES[0]);
  const [name, setName] = useState("");
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState(null); // {type: 'confirmed'|'escalated'|'error', message}
  const [loading, setLoading] = useState(false);
  const date = todayISO();

  async function loadSlots() {
    const res = await fetch(`${API_BASE}/slots?date=${date}`);
    const data = await res.json();
    setSlots(data.slots || []);
  }

  useEffect(() => {
    loadSlots();
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!selected) {
      setStatus({ type: "error", message: "Pick a time slot first." });
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientName: name || "Patient", procedure, date, time: selected }),
      });
      const data = await res.json();
      if (data.status === "confirmed") {
        setStatus({ type: "confirmed", message: `You're booked for ${procedure} at ${selected} today.` });
        setSelected(null);
        loadSlots();
      } else if (data.status === "escalated") {
        setStatus({ type: "escalated", message: `We need a staff member to confirm this (${data.reason}). They'll be in touch shortly.` });
      } else {
        setStatus({ type: "error", message: data.error || "Something went wrong." });
      }
    } catch (err) {
      setStatus({ type: "error", message: `Couldn't reach the booking server: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="widget">
      <header className="widget-header">
        <h1>Book an appointment</h1>
        <p>Bright Smile Dental — pick a procedure and a time that works for you.</p>
      </header>

      <form onSubmit={submit} className="widget-form">
        <label>
          Procedure
          <select value={procedure} onChange={(e) => setProcedure(e.target.value)}>
            {PROCEDURES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>

        <label>
          Your name
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sarah Mitchell" />
        </label>

        <div className="slots-label">Today's available times</div>
        <div className="slot-grid">
          {slots.length === 0 && <div className="empty">No slots left today — try calling instead.</div>}
          {slots.map((s) => (
            <button
              type="button"
              key={s}
              className={"slot" + (selected === s ? " selected" : "")}
              onClick={() => setSelected(s)}
            >
              {s}
            </button>
          ))}
        </div>

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? "Booking…" : "Confirm booking"}
        </button>
      </form>

      {status && <div className={`status status-${status.type}`}>{status.message}</div>}
    </div>
  );
}
