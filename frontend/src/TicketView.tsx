import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, type Priority, type Status, type TicketDetail, type User } from "./api";

export function TicketView({ id, user, onBack }: { id: number; user: User; onBack: () => void }) {
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => api.ticket(id).then(setTicket), [id]);

  useEffect(() => {
    load().catch((cause: Error) => setError(cause.message));
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      await load();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await api.reply(id, reply);
      setReply("");
    });
  }

  return (
    <>
      <button className="link" onClick={onBack}>
        ← All tickets
      </button>
      {error && <p role="alert" className="error">{error}</p>}
      {ticket && (
        <>
          <div className="row">
            <h1>{ticket.subject}</h1>
            {user.role === "AGENT" ? (
              <select
                aria-label="Ticket status"
                value={ticket.status}
                onChange={(e) => void run(() => api.setStatus(id, e.target.value as Status))}
              >
                <option value="OPEN">Open</option>
                <option value="PENDING">Pending</option>
                <option value="CLOSED">Closed</option>
              </select>
            ) : (
              <span className={`badge ${ticket.status.toLowerCase()}`}>{ticket.status.toLowerCase()}</span>
            )}
            {user.role === "AGENT" ? (
              <select
                aria-label="Ticket priority"
                value={ticket.priority}
                onChange={(e) => void run(() => api.setPriority(id, e.target.value as Priority))}
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
              </select>
            ) : (
              <span className={`badge priority-${ticket.priority.toLowerCase()}`}>{ticket.priority.toLowerCase()}</span>
            )}
          </div>
          <div className="card">
            <small>{ticket.requester.name}</small>
            <p>{ticket.body}</p>
          </div>
          {ticket.comments.map((comment) => (
            <div className="card" key={comment.id}>
              <small>
                {comment.author.name}
                {comment.author.role === "AGENT" && " (support)"}, {new Date(comment.createdAt).toLocaleString()}
              </small>
              <p>{comment.body}</p>
            </div>
          ))}
          <form className="card" onSubmit={send}>
            <label>
              Reply
              <textarea required rows={3} maxLength={5000} value={reply} onChange={(e) => setReply(e.target.value)} />
            </label>
            <button>Send reply</button>
          </form>
        </>
      )}
    </>
  );
}
