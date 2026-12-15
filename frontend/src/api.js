// Cliente da Biblioteca API — pronto para copiar para src/api.js do front (Vite + React).
// Baseado nos endpoints reais inspecionados em 13/12/2026 (biblioteca-mapa-api.md).
// Sem autenticação. Listagens retornam array puro. Erros vêm como { detail: ... }.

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
        message = data.detail; // ex.: "ISBN já cadastrado", livro indisponível
      } else if (Array.isArray(data.detail)) {
        // Erros de validação do FastAPI/Pydantic
        message = data.detail.map((item) => item.msg).join("; ");
      }
    } catch {
      // resposta sem JSON: mantém a mensagem com o status
    }
    throw new Error(message);
  }

  return response.json();
}

// ---- Livros ----
// Livro: { id, title, author, isbn, year, available }
export const listBooks = () => request("/books/?skip=0&limit=100");
export const getBook = (id) => request(`/books/${id}`);
export const createBook = ({ title, author, isbn, year }) =>
  request("/books/", {
    method: "POST",
    body: JSON.stringify({ title, author, isbn, year: year || null }),
  });
// Não existe PUT/PATCH/DELETE de livros na API hoje: sem editar/excluir na tela.

// ---- Membros ----
// Membro: { id, name, email, phone }
export const listMembers = () => request("/members/");
export const createMember = ({ name, email, phone }) =>
  request("/members/", {
    method: "POST",
    body: JSON.stringify({ name, email, phone: phone || null }),
  });

// ---- Empréstimos ----
// Datas são geradas no servidor. Criar empréstimo marca o livro como
// indisponível (available=false); devolver marca available=true.
export const listLoans = () => request("/loans/");
export const createLoan = ({ bookId, memberId }) =>
  request("/loans/", {
    method: "POST",
    body: JSON.stringify({ book_id: bookId, member_id: memberId }),
  });
export const returnLoan = (loanId) =>
  request(`/loans/${loanId}/return`, { method: "POST" });
