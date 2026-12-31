import { useEffect, useState, type FormEvent } from "react";
import { api, type Priority, type TicketPage } from "./api";

export function TicketList({ onOpen }: { onOpen: (id: number) => void }) {
  const [filter, setFilter] = useState({ status: "", priority: "", q: "", page: 1 });
  const [data, setData] = useState<TicketPage | null>(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let current = true;
    api
      .tickets(filter)
      .then((page) => {
        if (!current) return;
        setData(page);
        setError("");
      })
      .catch((cause: Error) => current && setError(cause.message));
    return () => {
      current = false;
    };
  }, [filter]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const ticket = await api.createTicket(
        String(form.get("subject")),
        String(form.get("body")),
        "NORMAL",
      );
      onOpen(ticket.id);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="row">
        <h1>Tickets</h1>
        <button onClick={() => setCreating(!creating)}>{creating ? "Cancel" : "New ticket"}</button>
      </div>
      {creating && (
        <form className="card" onSubmit={create}>
          <label>
            Subject
            <input name="subject" required maxLength={200} />
          </label>
          <label>
            Description
            <textarea name="body" required rows={4} maxLength={5000} />
          </label>
          <label>
            Priority
            <select name="priority" aria-label="Priority" defaultValue="NORMAL">
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
            </select>
          </label>
          <button>Create ticket</button>
        </form>
      )}
      <div className="row filters">
        <input
          type="search"
          aria-label="Search subjects"
          placeholder="Search subjects"
          value={filter.q}
          onChange={(e) => setFilter({ ...filter, q: e.target.value, page: 1 })}
        />
        <select
          aria-label="Status"
          value={filter.status}
          onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })}
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="PENDING">Pending</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select
          aria-label="Priority"
          value={filter.priority}
          onChange={(e) => setFilter({ ...filter, priority: e.target.value, page: 1 })}
        >
          <option value="">All priorities</option>
          <option value="LOW">Low</option>
          <option value="NORMAL">Normal</option>
          <option value="HIGH">High</option>
        </select>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {data && data.items.length === 0 && <p>No tickets found.</p>}
      <ul className="tickets">
        {data?.items.map((ticket) => (
          <li key={ticket.id}>
            <button className="ticket" onClick={() => onOpen(ticket.id)}>
              <span>
                #{ticket.id} {ticket.subject}
                <small>
                  {ticket.requester.name}, {new Date(ticket.createdAt).toLocaleString()}
                </small>
              </span>
              <span className={`badge ${ticket.status.toLowerCase()}`}>{ticket.status.toLowerCase()}</span>
                <span className={`badge priority-${ticket.priority.toLowerCase()}`}>{ticket.priority.toLowerCase()}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="row">
        <button disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>
          Previous
        </button>
        <span>
          Page {filter.page} of {pages}
        </span>
        <button disabled={filter.page >= pages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>
          Next
        </button>
      </div>
    </>
  );
}
