import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "./api";
import type { Service } from "./types";

interface Props {
  token: string;
  services: Service[];
  onChanged: () => Promise<void>;
  onLogout: () => void;
}

export default function OwnerPanel({ token, services, onChanged, onLogout }: Props) {
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      onLogout();
      return;
    }
    setError(err instanceof Error ? err.message : "Something went wrong");
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await api("/services", {
        method: "POST",
        token,
        body: {
          name,
          durationMinutes: Number(duration),
          price: Number(price),
        },
      });
      setName("");
      setDuration("");
      setPrice("");
      await onChanged();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setError("");
    try {
      await api(`/services/${id}`, { method: "DELETE", token });
      await onChanged();
    } catch (err) {
      handleError(err);
    }
  }

  return (
    <section className="card">
      <h2>Manage services (owner)</h2>

      <form onSubmit={handleAdd}>
        <div>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
        </div>
        <div>
          <label>
            Duration (minutes)
            <input
              type="number"
              min="1"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              required
            />
          </label>
        </div>
        <div>
          <label>
            Price
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </label>
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={busy}>
          {busy ? "Adding..." : "Add service"}
        </button>
      </form>

      <ul>
        {services.map((s) => (
          <li key={s.id}>
            <span>
              {s.name} ({s.durationMinutes} min, ${s.price})
            </span>
            <button className="secondary" onClick={() => handleDelete(s.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}