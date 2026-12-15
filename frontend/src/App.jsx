import { useEffect, useState } from "react";
import {
  listBooks,
  createBook,
  listMembers,
  createMember,
  listLoans,
  createLoan,
  returnLoan,
} from "./api";
import "./App.css";

export default function App() {
  const [tab, setTab] = useState("livros");
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", year: "" });
  const [memberForm, setMemberForm] = useState({ name: "", email: "", phone: "" });
  const [loanForm, setLoanForm] = useState({ bookId: "", memberId: "" });

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [booksData, membersData, loansData] = await Promise.all([
        listBooks(),
        listMembers(),
        listLoans(),
      ]);
      setBooks(booksData);
      setMembers(membersData);
      setLoans(loansData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateBook(event) {
    event.preventDefault();
    try {
      setError("");
      await createBook({ ...bookForm, year: bookForm.year ? Number(bookForm.year) : null });
      setBookForm({ title: "", author: "", isbn: "", year: "" });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateMember(event) {
    event.preventDefault();
    try {
      setError("");
      await createMember(memberForm);
      setMemberForm({ name: "", email: "", phone: "" });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateLoan(event) {
    event.preventDefault();
    try {
      setError("");
      await createLoan({
        bookId: Number(loanForm.bookId),
        memberId: Number(loanForm.memberId),
      });
      setLoanForm({ bookId: "", memberId: "" });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReturn(loanId) {
    try {
      setError("");
      await returnLoan(loanId);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredBooks = books.filter((book) =>
    `${book.title} ${book.author}`.toLowerCase().includes(search.toLowerCase())
  );
  const availableBooks = books.filter((book) => book.available);
  const activeLoans = loans.filter((loan) => !loan.returned && !loan.return_date && !loan.returned_at);
  const bookName = (id) => books.find((book) => book.id === id)?.title ?? `Livro #${id}`;
  const memberName = (id) => members.find((member) => member.id === id)?.name ?? `Membro #${id}`;

  return (
    <div className="layout">
      <header className="header">
        <div>
          <h1>📚 Biblioteca</h1>
          <p>Sistema de gerenciamento de acervo e empréstimos</p>
        </div>
        <div className="stats">
          <div className="stat"><strong>{books.length}</strong><span>livros</span></div>
          <div className="stat"><strong>{availableBooks.length}</strong><span>disponíveis</span></div>
          <div className="stat"><strong>{members.length}</strong><span>membros</span></div>
          <div className="stat"><strong>{activeLoans.length}</strong><span>empréstimos ativos</span></div>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === "livros" ? "active" : ""} onClick={() => setTab("livros")}>Livros</button>
        <button className={tab === "membros" ? "active" : ""} onClick={() => setTab("membros")}>Membros</button>
        <button className={tab === "emprestimos" ? "active" : ""} onClick={() => setTab("emprestimos")}>Empréstimos</button>
      </nav>

      {error && <div className="error">{error}</div>}
      {loading && <p className="muted">Carregando...</p>}

      {tab === "livros" && (
        <section className="grid">
          <form className="card form" onSubmit={handleCreateBook}>
            <h2>Cadastrar livro</h2>
            <input placeholder="Título" value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} required />
            <input placeholder="Autor" value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} required />
            <input placeholder="ISBN (mínimo 10 caracteres)" value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} required />
            <input placeholder="Ano (opcional)" type="number" value={bookForm.year} onChange={(e) => setBookForm({ ...bookForm, year: e.target.value })} />
            <button type="submit">Cadastrar livro</button>
          </form>

          <div className="card">
            <h2>Acervo</h2>
            <input className="search" placeholder="Buscar por título ou autor" value={search} onChange={(e) => setSearch(e.target.value)} />
            {filteredBooks.length === 0 && !loading && <p className="muted">Nenhum livro encontrado.</p>}
            <ul className="list">
              {filteredBooks.map((book) => (
                <li key={book.id}>
                  <div>
                    <strong>{book.title}</strong>
                    <span>{book.author}{book.year ? ` · ${book.year}` : ""}</span>
                    <small>ISBN {book.isbn}</small>
                  </div>
                  <span className={book.available ? "badge ok" : "badge loaned"}>
                    {book.available ? "Disponível" : "Emprestado"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {tab === "membros" && (
        <section className="grid">
          <form className="card form" onSubmit={handleCreateMember}>
            <h2>Cadastrar membro</h2>
            <input placeholder="Nome" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} required />
            <input placeholder="E-mail" type="email" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} required />
            <input placeholder="Telefone (opcional)" value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} />
            <button type="submit">Cadastrar membro</button>
          </form>

          <div className="card">
            <h2>Membros</h2>
            {members.length === 0 && !loading && <p className="muted">Nenhum membro cadastrado.</p>}
            <ul className="list">
              {members.map((member) => (
                <li key={member.id}>
                  <div>
                    <strong>{member.name}</strong>
                    <span>{member.email}</span>
                    {member.phone && <small>{member.phone}</small>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {tab === "emprestimos" && (
        <section className="grid">
          <form className="card form" onSubmit={handleCreateLoan}>
            <h2>Novo empréstimo</h2>
            <select value={loanForm.bookId} onChange={(e) => setLoanForm({ ...loanForm, bookId: e.target.value })} required>
              <option value="">Selecione um livro disponível</option>
              {availableBooks.map((book) => (
                <option key={book.id} value={book.id}>{book.title} — {book.author}</option>
              ))}
            </select>
            <select value={loanForm.memberId} onChange={(e) => setLoanForm({ ...loanForm, memberId: e.target.value })} required>
              <option value="">Selecione um membro</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
            <button type="submit">Registrar empréstimo</button>
            {availableBooks.length === 0 && <p className="muted">Nenhum livro disponível no momento.</p>}
            {members.length === 0 && <p className="muted">Cadastre um membro antes de emprestar.</p>}
          </form>

          <div className="card">
            <h2>Empréstimos</h2>
            {loans.length === 0 && !loading && <p className="muted">Nenhum empréstimo registrado.</p>}
            <ul className="list">
              {loans.map((loan) => {
                const returned = loan.returned || loan.return_date || loan.returned_at;
                return (
                  <li key={loan.id}>
                    <div>
                      <strong>{bookName(loan.book_id)}</strong>
                      <span>para {memberName(loan.member_id)}</span>
                      <small>{returned ? "Devolvido" : "Em andamento"}</small>
                    </div>
                    {!returned && (
                      <button className="secondary" onClick={() => handleReturn(loan.id)}>
                        Devolver
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
