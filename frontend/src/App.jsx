import { useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import {
  Library,
  BookOpen,
  Users,
  ArrowLeftRight,
  Search,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Clock,
  RotateCcw,
} from "lucide-react";
import {
  listBooks,
  createBook,
  updateBook,
  deleteBook,
  listMembers,
  createMember,
  updateMember,
  deleteMember,
  listLoans,
  createLoan,
  returnLoan,
  seedDatabase,
} from "./api";
import { BookCover } from "./components/BookCover";
import { LoanModal } from "./components/LoanModal";

function formatDate(dateStr) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function App() {
  const [tab, setTab] = useState("livros");
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Filtros
  const [search, setSearch] = useState("");
  const [bookAvailability, setBookAvailability] = useState("all");
  const [loanFilter, setLoanFilter] = useState("all");

  // Formulários e edição
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", year: "" });
  const [editingBookId, setEditingBookId] = useState(null);

  const [memberForm, setMemberForm] = useState({ name: "", email: "", phone: "" });
  const [editingMemberId, setEditingMemberId] = useState(null);

  // Modal de empréstimo rápido
  const [selectedBookForLoan, setSelectedBookForLoan] = useState(null);

  async function loadAll() {
    try {
      setLoading(true);
      const [booksData, membersData, loansData] = await Promise.all([
        listBooks(),
        listMembers(),
        listLoans(),
      ]);
      setBooks(booksData);
      setMembers(membersData);
      setLoans(loansData);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSeed() {
    try {
      setSeeding(true);
      await seedDatabase();
      toast.success("Dados de demonstração carregados!");
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSeeding(false);
    }
  }

  // --- Livros ---
  async function handleBookSubmit(e) {
    e.preventDefault();
    try {
      const payload = {
        ...bookForm,
        year: bookForm.year ? Number(bookForm.year) : null,
      };
      if (editingBookId) {
        await updateBook(editingBookId, payload);
        toast.success("Livro atualizado com sucesso!");
        setEditingBookId(null);
      } else {
        await createBook(payload);
        toast.success("Livro cadastrado no acervo!");
      }
      setBookForm({ title: "", author: "", isbn: "", year: "" });
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function startEditBook(book) {
    setEditingBookId(book.id);
    setBookForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      year: book.year ?? "",
    });
  }

  async function handleDeleteBook(book) {
    try {
      await deleteBook(book.id);
      toast.success(`"${book.title}" removido do acervo.`);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  // --- Membros ---
  async function handleMemberSubmit(e) {
    e.preventDefault();
    try {
      if (editingMemberId) {
        await updateMember(editingMemberId, memberForm);
        toast.success("Dados do leitor atualizados!");
        setEditingMemberId(null);
      } else {
        await createMember(memberForm);
        toast.success("Leitor cadastrado com sucesso!");
      }
      setMemberForm({ name: "", email: "", phone: "" });
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function startEditMember(member) {
    setEditingMemberId(member.id);
    setMemberForm({
      name: member.name,
      email: member.email,
      phone: member.phone ?? "",
    });
  }

  async function handleDeleteMember(member) {
    try {
      await deleteMember(member.id);
      toast.success(`Leitor ${member.name} removido.`);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  // --- Empréstimos ---
  async function handleConfirmLoan(payload) {
    try {
      await createLoan(payload);
      toast.success("Empréstimo registrado!");
      await loadAll();
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }

  async function handleReturn(loanId) {
    try {
      await returnLoan(loanId);
      toast.success("Devolução registrada e livro liberado!");
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  // Métricas e filtros em memória
  const availableBooks = books.filter((b) => b.available);
  const activeLoans = loans.filter((l) => !l.returned);
  const overdueLoans = loans.filter((l) => l.is_overdue);

  const filteredBooks = books.filter((book) => {
    const matchesSearch = `${book.title} ${book.author} ${book.isbn}`
      .toLowerCase()
      .includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (bookAvailability === "available") return book.available;
    if (bookAvailability === "loaned") return !book.available;
    return true;
  });

  const filteredLoans = loans.filter((loan) => {
    if (loanFilter === "active") return !loan.returned;
    if (loanFilter === "overdue") return loan.is_overdue;
    if (loanFilter === "returned") return loan.returned;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Toaster position="top-right" richColors />

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Library className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Biblioteca Digital
              </h1>
              <p className="text-xs text-slate-500">
                Gestão de acervo, leitores, prazos e circulação
              </p>
            </div>
          </div>

          <button
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 sm:self-auto"
          >
            <Sparkles className="h-4 w-4" />
            {seeding ? "Carregando..." : "Carregar dados de demo"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* KPIs */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <KpiCard label="Total no acervo" value={books.length} icon={BookOpen} color="indigo" />
          <KpiCard label="Disponíveis" value={availableBooks.length} icon={CheckCircle2} color="emerald" />
          <KpiCard label="Leitores" value={members.length} icon={Users} color="sky" />
          <KpiCard label="Emprestados" value={activeLoans.length} icon={ArrowLeftRight} color="amber" />
          <KpiCard label="Em atraso" value={overdueLoans.length} icon={AlertTriangle} color="rose" />
        </section>

        {/* Navegação por abas */}
        <nav className="mt-7 flex gap-2 border-b border-slate-200 pb-3">
          <TabButton
            active={tab === "livros"}
            onClick={() => setTab("livros")}
            icon={BookOpen}
            label="Acervo"
            count={books.length}
          />
          <TabButton
            active={tab === "membros"}
            onClick={() => setTab("membros")}
            icon={Users}
            label="Leitores"
            count={members.length}
          />
          <TabButton
            active={tab === "emprestimos"}
            onClick={() => setTab("emprestimos")}
            icon={ArrowLeftRight}
            label="Empréstimos"
            count={activeLoans.length}
            alertCount={overdueLoans.length}
          />
        </nav>

        {/* ABA: LIVROS */}
        {tab === "livros" && (
          <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Formulário */}
            <form
              onSubmit={handleBookSubmit}
              className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4"
            >
              <h2 className="text-base font-bold text-slate-900">
                {editingBookId ? "Editar livro" : "Novo livro"}
              </h2>
              <p className="mb-4 text-xs text-slate-500">
                ISBNs válidos carregam a capa automaticamente.
              </p>

              <div className="space-y-3">
                <input
                  placeholder="Título do livro"
                  value={bookForm.title}
                  onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  placeholder="Autor"
                  value={bookForm.author}
                  onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  placeholder="ISBN (mínimo 10 caracteres)"
                  value={bookForm.isbn}
                  onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  placeholder="Ano de publicação (opcional)"
                  type="number"
                  value={bookForm.year}
                  onChange={(e) => setBookForm({ ...bookForm, year: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  {editingBookId ? "Salvar alterações" : "Cadastrar"}
                </button>
                {editingBookId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBookId(null);
                      setBookForm({ title: "", author: "", isbn: "", year: "" });
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            {/* Listagem do Acervo */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    placeholder="Buscar por título, autor ou ISBN..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex rounded-xl border border-slate-200 bg-white p-1">
                  {[
                    { id: "all", label: "Todos" },
                    { id: "available", label: "Disponíveis" },
                    { id: "loaned", label: "Emprestados" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setBookAvailability(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        bookAvailability === f.id
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <p className="py-10 text-center text-sm text-slate-400">Carregando acervo...</p>
              ) : filteredBooks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <p className="text-sm font-medium text-slate-700">Nenhum livro encontrado</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Cadastre um livro ao lado ou clique em &ldquo;Carregar dados de demo&rdquo; no topo.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredBooks.map((book) => (
                    <div
                      key={book.id}
                      className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300"
                    >
                      <BookCover isbn={book.isbn} title={book.title} />

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="line-clamp-2 text-sm font-bold text-slate-900">
                              {book.title}
                            </h3>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                book.available
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {book.available ? "Disponível" : "Emprestado"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-600">
                            {book.author} {book.year ? `· ${book.year}` : ""}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-slate-400">
                            ISBN {book.isbn}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                          {book.available ? (
                            <button
                              onClick={() => setSelectedBookForLoan(book)}
                              className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                            >
                              Emprestar
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Em circulação</span>
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => startEditBook(book)}
                              title="Editar livro"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteBook(book)}
                              title="Excluir livro"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ABA: MEMBROS */}
        {tab === "membros" && (
          <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleMemberSubmit}
              className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4"
            >
              <h2 className="text-base font-bold text-slate-900">
                {editingMemberId ? "Editar leitor" : "Novo leitor"}
              </h2>
              <p className="mb-4 text-xs text-slate-500">
                Cadastre leitores habilitados a retirar exemplares.
              </p>

              <div className="space-y-3">
                <input
                  placeholder="Nome completo"
                  value={memberForm.name}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  placeholder="E-mail"
                  type="email"
                  value={memberForm.email}
                  onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  placeholder="Telefone (opcional)"
                  value={memberForm.phone}
                  onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  {editingMemberId ? "Salvar" : "Cadastrar"}
                </button>
                {editingMemberId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMemberId(null);
                      setMemberForm({ name: "", email: "", phone: "" });
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-8">
              {members.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <p className="text-sm font-medium text-slate-700">Nenhum leitor cadastrado</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{member.name}</h3>
                          <p className="text-xs text-slate-500">{member.email}</p>
                          {member.phone && (
                            <p className="mt-0.5 text-[11px] text-slate-400">{member.phone}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditMember(member)}
                          title="Editar leitor"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteMember(member)}
                          title="Excluir leitor"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ABA: EMPRÉSTIMOS */}
        {tab === "emprestimos" && (
          <section className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                {[
                  { id: "all", label: `Todos (${loans.length})` },
                  { id: "active", label: `Em andamento (${activeLoans.length})` },
                  { id: "overdue", label: `Atrasados (${overdueLoans.length})` },
                  { id: "returned", label: `Devolvidos (${loans.length - activeLoans.length})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setLoanFilter(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      loanFilter === item.id
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredLoans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Nenhum empréstimo neste filtro
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredLoans.map((loan) => {
                  const bookTitle =
                    loan.book?.title ??
                    books.find((b) => b.id === loan.book_id)?.title ??
                    `Livro #${loan.book_id}`;
                  const memberName =
                    loan.member?.name ??
                    members.find((m) => m.id === loan.member_id)?.name ??
                    `Membro #${loan.member_id}`;

                  return (
                    <div
                      key={loan.id}
                      className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 shadow-2xs sm:flex-row sm:items-center ${
                        loan.is_overdue ? "border-rose-200 bg-rose-50/30" : "border-slate-200"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{bookTitle}</h3>

                          {loan.returned ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Devolvido em {formatDate(loan.return_date)}
                            </span>
                          ) : loan.is_overdue ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                              <AlertTriangle className="h-3 w-3" />
                              Atrasado ({loan.days_overdue}d) · Multa {formatBRL(loan.fine_amount)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                              <Clock className="h-3 w-3" />
                              No prazo
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600">
                          Leitor: <strong className="font-medium">{memberName}</strong> · Retirada:{" "}
                          {formatDate(loan.loan_date)} · Prazo:{" "}
                          <strong>{formatDate(loan.due_date)}</strong>
                        </p>
                      </div>

                      {!loan.returned && (
                        <button
                          onClick={() => handleReturn(loan.id)}
                          className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 sm:self-auto"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Registrar devolução
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Modal de empréstimo rápido */}
      <LoanModal
        book={selectedBookForLoan}
        members={members}
        onClose={() => setSelectedBookForLoan(null)}
        onConfirm={handleConfirmLoan}
      />
    </div>
  );
}

function KpiCard({ label, value, icon: Icon, color }) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    sky: "bg-sky-50 text-sky-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className={`rounded-lg p-1.5 ${styles[color]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label, count, alertCount = 0 }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-indigo-600 text-white shadow-2xs"
          : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          active ? "bg-indigo-500 text-white" : "bg-slate-200 text-slate-700"
        }`}
      >
        {count}
      </span>
      {alertCount > 0 && (
        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {alertCount}
        </span>
      )}
    </button>
  );
}