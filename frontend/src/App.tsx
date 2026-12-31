import { useEffect, useState } from "react";
import { api, type User } from "./api";
import { Login } from "./Login";
import { TicketView } from "./TicketView";
import { TicketList } from "./TicketList";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [ticketId, setTicketId] = useState<number | null>(null);

  useEffect(() => {
    api
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Login onLogin={setUser} />;

  async function logout() {
    await api.logout();
    setTicketId(null);
    setUser(null);
  }

  return (
    <>
      <header className="topbar">
        <strong>Helpdesk Lite</strong>
        <span>
          {user.name} ({user.role === "AGENT" ? "agent" : "customer"}){" "}
          <button className="link" onClick={logout}>
            Sign out
          </button>
        </span>
      </header>
      <main>
        {ticketId ? (
          <TicketView id={ticketId} user={user} onBack={() => setTicketId(null)} />
        ) : (
          <TicketList onOpen={setTicketId} />
        )}
      </main>
    </>
  );
}
