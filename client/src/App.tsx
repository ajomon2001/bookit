import { useEffect, useState } from "react";
import { api } from "./api";
import AuthForm from "./AuthForm";
import BookingSection from "./BookingSection";
import OwnerPanel from "./OwnerPanel";
import { getRole } from "../../src/auth";
import type { Service } from "./types";

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token")
  );
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const role = getRole(token);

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
    <main>
      <h1>BookIt</h1>

      {token ? (
        <p>
          You are logged in.{" "}
          <button className="secondary" onClick={handleLogout}>
            Log out
          </button>
        </p>
      ) : (
        <AuthForm onLogin={handleLogin} />
      )}

      <section className="card">
        <h2>Services</h2>

        {loading && <p>Loading...</p>}
        {error && <p className="error">Could not load services: {error}</p>}
        {!loading && !error && services.length === 0 && <p>No services yet.</p>}

        <ul>
          {services.map((s) => (
            <li key={s.id}>
              <span>{s.name}</span>
              <span>
                {s.durationMinutes} min - ${s.price}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {token && (
        <BookingSection token={token} services={services} onLogout={handleLogout} />
      )}

      {token && role === "owner" && (
        <OwnerPanel
          token={token}
          services={services}
          onChanged={loadServices}
          onLogout={handleLogout}
        />
      )}
    </main>
  );
}