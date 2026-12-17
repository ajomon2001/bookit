import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "./api";
import type { Booking, Service } from "./types";

interface Props {
  token: string;
  services: Service[];
  onLogout: () => void;
}

export default function BookingSection({ token, services, onLogout }: Props) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [serviceId, setServiceId] = useState("");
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
    setError("");
    setBusy(true);

    try {
      await api("/bookings", {
        method: "POST",
        token,
        body: {
          serviceId: Number(serviceId),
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
    <div>
      <section className="card">
        <h2>Book a service</h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label>
              Service
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                required
              >
                <option value="">Choose a service</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMinutes} min)
                  </option>
                ))}
              </select>
            </label>
          </div>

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

          <button type="submit" disabled={busy}>
            {busy ? "Booking..." : "Book"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Your bookings</h2>

        {bookings.length === 0 && <p>No bookings yet.</p>}

        <ul>
          {bookings.map((b) => (
            <li key={b.id}>
              <span>
                {b.serviceName} for {b.customerName}
                <br />
                {new Date(b.startTime).toLocaleString()}
              </span>
              <button className="secondary" onClick={() => handleCancel(b.id)}>
                Cancel
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}