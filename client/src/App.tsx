import { useEffect, useState } from "react";
import { api } from "./api";
import AuthForm from "./AuthForm";
import BookingSection from "./BookingSection";
import type { Service } from "./types";

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token")
  );
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Service[]>("/services")
      .then((data) => setServices(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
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
          You are logged in. <button onClick={handleLogout}>Log out</button>
        </p>
      ) : (
        <AuthForm onLogin={handleLogin} />
      )}

      <h2>Services</h2>

      {loading && <p>Loading...</p>}
      {error && <p>Could not load services: {error}</p>}
      {!loading && !error && services.length === 0 && <p>No services yet.</p>}

      <ul>
        {services.map((s) => (
          <li key={s.id}>
            {s.name} - {s.durationMinutes} min - ${s.price}
          </li>
        ))}
      </ul>

      {token && (
        <BookingSection token={token} services={services} onLogout={handleLogout} />
      )}
    </main>
  );
}