const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "biblioteca_token";

let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignora caso localStorage esteja bloqueado
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignora caso localStorage esteja bloqueado
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function request(path, options = {}) {
  const {
    headers: customHeaders,
    auth = true,
    handleUnauthorized = true,
    ...fetchOptions
  } = options;

  const token = auth ? getStoredToken() : null;
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...customHeaders,
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
  });

  if (!response.ok) {
    if (
      response.status === 401 &&
      auth &&
      token &&
      handleUnauthorized &&
      typeof unauthorizedHandler === "function"
    ) {
      unauthorizedHandler();
    }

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

// ---- Autenticação ----
export const login = ({ email, password }) =>
  request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    auth: false,
    handleUnauthorized: false,
  });

export const getMe = ({ silent = false } = {}) =>
  request("/auth/me", { handleUnauthorized: !silent });

// ---- Livros ----
export const listBooks = ({ search = "", available = null } = {}) => {
  const params = new URLSearchParams({ skip: "0", limit: "100" });
  if (search.trim()) params.set("search", search.trim());
  if (available !== null) params.set("available", String(available));
  return request(`/books/?${params.toString()}`, { auth: false });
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