import { useState, type FormEvent } from "react";
import { api, type User } from "./api";

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      onLogin(await api.login(email, password));
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  return (
    <main className="login">
      <h1>Helpdesk Lite</h1>
      <form className="card" onSubmit={submit}>
        <label>
          Email
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button>Sign in</button>
      </form>
    </main>
  );
}
