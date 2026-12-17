import { useEffect, useState } from "react";
import { api } from "./api";
import AuthForm from "./AuthForm";
import BookingSection from "./BookingSection";
import OwnerPanel from "./OwnerPanel";
import { getRole } from "./auth";
import { toneFor } from "./ui";
import type { Service } from "./types";

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token")
  );
  const [services, setServices] = useState<Service[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const role = getRole(token);
  const selected = services.find((s) => s.id === selectedId) ?? null;

  async function loadServices() {
    try {
      setServices(await api<Service[]>("/services"));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load services");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, []);

  function handleLogin(newToken: string) {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setToken(null);
  }

  return (
    <>
      <header className="app-header">
        <div className="container header-inner">
          <span className="brand">
            <span className="logo">B</span>BookIt
          </span>
          {token && (
            <button className="secondary" onClick={handleLogout}>
              Log out
            </button>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="container">
          <h1>Book your next appointment in seconds</h1>
          <p>Choose a service, pick a time, and you're all set. No phone calls.</p>
          <a className="btn-light" href="#booking">
            Book now
          </a>
        </div>
      </section>

      <main className="container">
        <div className="layout" id="booking">
          <section className="card services-card">
            <h2>Choose a service</h2>

            {loading && <p className="muted">Loading...</p>}
            {error && <p className="error">Could not load services: {error}</p>}
            {!loading && !error && services.length === 0 && (
              <p className="muted">No services yet.</p>
            )}

            <div className="service-list">
              {services.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className={`service-card${s.id === selectedId ? " selected" : ""}`}
                  onClick={() => setSelectedId(s.id)}
                >
                  <span className="avatar" style={{ background: toneFor(s.id) }}>
                    {s.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="service-info">
                    <h3>{s.name}</h3>
                    <span className="muted">{s.durationMinutes} min</span>
                  </span>
                  <span className="price">${s.price}</span>
                </button>
              ))}
            </div>
          </section>

          {token ? (
            <BookingSection token={token} selected={selected} onLogout={handleLogout} />
          ) : (
            <AuthForm onLogin={handleLogin} />
          )}
        </div>

        {token && role === "owner" && (
          <OwnerPanel
            token={token}
            services={services}
            onChanged={loadServices}
            onLogout={handleLogout}
          />
        )}
      </main>

      <footer className="footer">BookIt, a booking portal</footer>
    </>
  );
}