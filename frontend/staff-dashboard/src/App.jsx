import { useEffect, useState, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "/api";
const POLL_MS = 5000;

export default function App() {
  const [bookings, setBookings] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [health, setHealth] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const [bRes, tRes, hRes] = await Promise.all([
        fetch(`${API_BASE}/bookings`),
        fetch(`${API_BASE}/tasks?status=open`),
        fetch(`${API_BASE}/health`),
      ]);
      setBookings((await bRes.json()).bookings || []);
      setTasks((await tRes.json()).tasks || []);
      setHealth(await hRes.json());
      setLastUpdated(new Date());
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  async function resolve(id) {
    await fetch(`${API_BASE}/tasks/${id}/resolve`, { method: "POST" });
    refresh();
  }

  const autoResolved = bookings.length;
  const total = autoResolved + tasks.length;
  const rate = total ? Math.round((autoResolved / total) * 100) : null;

  return (
    <div className="dash">
      <header className="dash-header">
        <div>
          <h1>{health?.clinic || "DentalFlow AI"} — staff console</h1>
          <p className="sub">
            PMS: {health?.pmsProvider || "—"} · Voice: {health?.voiceProvider || "—"} ·
            {" "}LLM intent: {health?.llmConfigured ? "Claude" : "keyword matcher"}
          </p>
        </div>
        <div className="stat-row">
          <div className="stat"><div className="num">{autoResolved}</div><div className="lab">Confirmed</div></div>
          <div className="stat"><div className="num">{tasks.length}</div><div className="lab">In queue</div></div>
          <div className="stat"><div className="num">{rate !== null ? rate + "%" : "—"}</div><div className="lab">Auto-resolved</div></div>
        </div>
      </header>

      {!health && <div className="banner">Can't reach the backend at {API_BASE} — is it running?</div>}

      <div className="columns">
        <section className="card">
          <h2>Staff task queue</h2>
          <p className="sub">Anything the system couldn't confidently resolve on its own.</p>
          {tasks.length === 0 && <div className="empty">Queue is empty.</div>}
          {tasks.map((t) => (
            <div className="item" key={t.id}>
              <div>
                <div className="title">{t.title}</div>
                <div className="meta">{t.meta} — {t.reason}</div>
                <div className="channel-pill">{t.channel}</div>
              </div>
              <button className="resolve-btn" onClick={() => resolve(t.id)}>Mark resolved</button>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>Confirmed bookings</h2>
          <p className="sub">Synced to the PMS adapter ({health?.pmsProvider || "—"}).</p>
          {bookings.length === 0 && <div className="empty">No bookings yet.</div>}
          {bookings.map((b) => (
            <div className="item" key={b.id}>
              <div>
                <div className="title">{b.procedure} — {b.patient_name}</div>
                <div className="meta">{b.channel} · {b.date} {b.time} {b.pms_synced ? "· synced" : "· sync pending"}</div>
              </div>
              <span className="pill confirmed">Confirmed</span>
            </div>
          ))}
        </section>
      </div>

      {lastUpdated && <footer className="footer">Last updated {lastUpdated.toLocaleTimeString()} · refreshes every {POLL_MS / 1000}s</footer>}
    </div>
  );
}
