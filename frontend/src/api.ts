export type Status = "OPEN" | "PENDING" | "CLOSED";
export type Priority = "LOW" | "NORMAL" | "HIGH";

export interface User {
  id: number;
  email: string;
  name: string;
  role: "CUSTOMER" | "AGENT";
}

export interface Ticket {
  id: number;
  subject: string;
  body: string;
  status: Status;
  priority: Priority;
  createdAt: string;
  requester: { name: string };
}

export interface Comment {
  id: number;
  body: string;
  createdAt: string;
  author: { name: string; role: User["role"] };
}

export type TicketDetail = Ticket & { comments: Comment[] };

export interface TicketPage {
  items: Ticket[];
  total: number;
  page: number;
  pageSize: number;
}

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? `The server answered ${res.status}`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  me: () => call<User>("/auth/me"),
  login: (email: string, password: string) => call<User>("/auth/login", "POST", { email, password }),
  logout: () => call<void>("/auth/logout", "POST"),
  tickets: (filter: { status: string; priority: string; q: string; page: number }) =>
    call<TicketPage>(`/tickets?${new URLSearchParams({ ...filter, page: String(filter.page) })}`),
  ticket: (id: number) => call<TicketDetail>(`/tickets/${id}`),
  createTicket: (subject: string, body: string, priority: Priority) =>
    call<Ticket>("/tickets", "POST", { subject, body, priority }),
  setStatus: (id: number, status: Status) => call<Ticket>(`/tickets/${id}`, "PATCH", { status }),
  setPriority: (id: number, priority: Priority) => call<Ticket>(`/tickets/${id}`, "PATCH", { priority }),
  reply: (id: number, body: string) => call<Comment>(`/tickets/${id}/comments`, "POST", { body }),
};
