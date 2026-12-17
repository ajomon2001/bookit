import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "./api";
import { toneFor } from "./ui";
import type { Booking, Service } from "./types";

interface Props {
  token: string;
  selected: Service | null;
  onLogout: () => void;
}

export default function BookingSection({ token, selected, onLogout }: Props) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      onLogout();
      return;
    }
    setError(err instanceof Error ? err.message : "Something went wrong");
  }

  async function loadBookings() {
    try {
      setBookings(await api<Booking[]>("/bookings", { token }));
    } catch (err) {
      handleError(err);
    }
  }

  useEffect(() => {
    loadBookings();
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError("");
    setBusy(true);

    try {
      await api("/bookings", {
        method: "POST",
        token,
        body: {
          serviceId: selected.id,
          customerName,
          startTime: new Date(startTime).toISOString(),
        },
      });
      setStartTime("");
      await loadBookings();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(id: number) {
    setError("");
    try {
      await api(`/bookings/${id}`, { method: "DELETE", token });
      await loadBookings();
    } catch (err) {
      handleError(err);
    }
  }

  return (
    <>
      <section className="card booking-form-card">
        <h2>Your appointment</h2>

        {selected ? (
          <div className="summary">
            <span className="avatar" style={{ background: toneFor(selected.id) }}>
              {selected.name.charAt(0).toUpperCase()}
            </span>
            <span className="service-info">
              <h3>{selected.name}</h3>
              <span className="muted">{selected.durationMinutes} min</span>
            </span>
            <span className="price">${selected.price}</span>
          </div>
        ) : (
          <p className="muted hint">Choose a service on the left to get started.</p>
        )}

        <form onSubmit={handleSubmit}>
          <div>
            <label>
              Your name
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
            </label>
          </div>

          <div>
            <label>
              Date and time
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </label>
          </div>

          {error && <p className="error">{error}</p>}

          <button type="submit" className="full" disabled={busy || !selected}>
            {busy ? "Booking..." : "Confirm booking"}
          </button>
        </form>
      </section>

      <section className="card bookings-card">
        <h2>Your bookings</h2>

        {bookings.length === 0 && <p className="muted">No bookings yet.</p>}

        <ul>
          {bookings.map((b) => {
            const d = new Date(b.startTime);
            return (
              <li key={b.id} className="booking-row">
                <div className="date-block">
                  <strong>{d.getDate()}</strong>
                  <span>{d.toLocaleString(undefined, { month: "short" })}</span>
                </div>
                <div className="booking-info">
                  <h3>{b.serviceName}</h3>
                  <span className="muted">
                    {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} for{" "}
                    {b.customerName}
                  </span>
                </div>
                <button className="secondary" onClick={() => handleCancel(b.id)}>
                  Cancel
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}