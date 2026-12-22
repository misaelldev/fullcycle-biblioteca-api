const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    let message = `Erro ${response.status}`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail)) {
        message = data.detail.map((item) => item.msg).join("; ");
      }
    } catch {
      // mantém status
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// ---- Livros ----
export const listBooks = ({ search = "", available = null } = {}) => {
  const params = new URLSearchParams({ skip: "0", limit: "100" });
  if (search.trim()) params.set("search", search.trim());
  if (available !== null) params.set("available", String(available));
  return request(`/books/?${params.toString()}`);
};

export const createBook = ({ title, author, isbn, year }) =>
  request("/books/", {
    method: "POST",
    body: JSON.stringify({ title, author, isbn, year: year || null }),
  });

export const updateBook = (id, { title, author, isbn, year }) =>
  request(`/books/${id}`, {
    method: "PUT",
    body: JSON.stringify({ title, author, isbn, year: year || null }),
  });

export const deleteBook = (id) =>
  request(`/books/${id}`, { method: "DELETE" });

// ---- Membros ----
export const listMembers = (search = "") => {
  const params = new URLSearchParams({ skip: "0", limit: "100" });
  if (search.trim()) params.set("search", search.trim());
  return request(`/members/?${params.toString()}`);
};

export const createMember = ({ name, email, phone }) =>
  request("/members/", {
    method: "POST",
    body: JSON.stringify({ name, email, phone: phone || null }),
  });

export const updateMember = (id, { name, email, phone }) =>
  request(`/members/${id}`, {
    method: "PUT",
    body: JSON.stringify({ name, email, phone: phone || null }),
  });

export const deleteMember = (id) =>
  request(`/members/${id}`, { method: "DELETE" });

// ---- Empréstimos ----
export const listLoans = (status = null) => {
  const params = new URLSearchParams({ skip: "0", limit: "100" });
  if (status) params.set("status", status);
  return request(`/loans/?${params.toString()}`);
};

export const createLoan = ({ bookId, memberId, days = 7 }) =>
  request("/loans/", {
    method: "POST",
    body: JSON.stringify({ book_id: bookId, member_id: memberId, days }),
  });

export const returnLoan = (loanId) =>
  request(`/loans/${loanId}/return`, { method: "POST" });

export const sendDueReminders = () =>
  request("/loans/reminders/send", { method: "POST" });

// ---- Seed de demonstração ----
export const seedDatabase = () =>
  request("/seed/", { method: "POST" });