import { useEffect, useState } from "react";
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Toaster, toast } from "sonner";
import {
  Library,
  LayoutDashboard,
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
  Sun,
  Moon,
  Mail,
  LogOut,
  Globe,
} from "lucide-react";
import {
  getStoredToken,
  setStoredToken,
  clearStoredToken,
  setUnauthorizedHandler,
  login,
  getMe,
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
  sendDueReminders,
  seedDatabase,
} from "./api";
import { BookCover } from "./components/BookCover";
import { LoanModal } from "./components/LoanModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { PublicCatalog } from "./components/PublicCatalog";
import { LoginView } from "./components/LoginView";
import { OverviewTab } from "./components/OverviewTab";

const SHOW_DEMO_SEED =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_SEED === "true";

const ADMIN_PATHS = ["/visao-geral", "/acervo", "/leitores", "/emprestimos"];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400";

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
  const navigate = useNavigate();
  const location = useLocation();

  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState(null);

  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);

  // Tema (lê a classe aplicada pelo script do index.html)
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });

  // Filtros
  const [search, setSearch] = useState("");
  const [bookAvailability, setBookAvailability] = useState("all");
  const [loanFilter, setLoanFilter] = useState("all");
  const [memberSearch, setMemberSearch] = useState("");
  const [loanSearch, setLoanSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  // Formulários e edição
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", year: "" });
  const [editingBookId, setEditingBookId] = useState(null);

  const [memberForm, setMemberForm] = useState({ name: "", email: "", phone: "" });
  const [editingMemberId, setEditingMemberId] = useState(null);

  // Modal de empréstimo rápido
  const [selectedBookForLoan, setSelectedBookForLoan] = useState(null);

  const fromPath = location.state?.from?.pathname;
  const loginRedirectPath = ADMIN_PATHS.includes(fromPath) ? fromPath : "/visao-geral";

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Ignora caso localStorage esteja bloqueado
    }
  }

  async function loadPublicBooks() {
    try {
      setLoading(true);
      const booksData = await listBooks();
      setBooks(booksData);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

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
    setUnauthorizedHandler(() => {
      clearStoredToken();
      setUser(null);
      setMembers([]);
      setLoans([]);
      setPendingDelete(null);
      setSelectedBookForLoan(null);
      navigate("/login", { replace: true });
      toast.error("Sessão expirada. Faça login novamente.");
    });

    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  useEffect(() => {
    async function bootstrap() {
      const token = getStoredToken();
      if (!token) {
        await loadPublicBooks();
        setAuthChecking(false);
        return;
      }

      try {
        const me = await getMe({ silent: true });
        setUser(me);
        await loadAll();
      } catch {
        clearStoredToken();
        setUser(null);
        await loadPublicBooks();
      } finally {
        setAuthChecking(false);
      }
    }

    bootstrap();
  }, []);

  async function handleLogin(credentials) {
    const data = await login(credentials);
    setStoredToken(data.access_token);
    setUser(data.user);
    navigate(loginRedirectPath, { replace: true });
    toast.success(`Bem-vindo(a), ${data.user.name}!`);
    await loadAll();
  }

  async function handleLogout() {
    clearStoredToken();
    setUser(null);
    setMembers([]);
    setLoans([]);
    setPendingDelete(null);
    setSelectedBookForLoan(null);
    setEditingBookId(null);
    setEditingMemberId(null);
    navigate("/", { replace: true });
    toast.success("Você saiu do painel administrativo.");
    await loadPublicBooks();
  }

  async function handleOpenAdmin() {
    navigate("/visao-geral");
    await loadAll();
  }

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

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    try {
      if (pendingDelete.type === "book") {
        await deleteBook(pendingDelete.item.id);
        toast.success(`"${pendingDelete.item.title}" removido do acervo.`);
      } else {
        await deleteMember(pendingDelete.item.id);
        toast.success(`Leitor ${pendingDelete.item.name} removido.`);
      }
      await loadAll();
    } catch (err) {
      toast.error(err.message);
      throw err;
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

  async function handleSendReminders() {
    try {
      setSendingReminders(true);
      const data = await sendDueReminders();
      if (data.sent > 0) {
        toast.success(`${data.sent} lembrete(s) enviado(s) por e-mail!`);
      } else if (data.checked === 0) {
        toast.info(`Nenhum empréstimo pendente na janela de ${data.window_days} dia(s).`);
      } else {
        toast.warning(`Verificados: ${data.checked} · Ignorados: ${data.skipped}`);
      }
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSendingReminders(false);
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

  const filteredMembers = members.filter((member) =>
    `${member.name} ${member.email} ${member.phone ?? ""}`
      .toLowerCase()
      .includes(memberSearch.toLowerCase())
  );

  const getLoanBookTitle = (loan) =>
    loan.book?.title ??
    books.find((b) => b.id === loan.book_id)?.title ??
    `Livro #${loan.book_id}`;

  const getLoanMemberName = (loan) =>
    loan.member?.name ??
    members.find((m) => m.id === loan.member_id)?.name ??
    `Membro #${loan.member_id}`;

  const filteredLoans = loans.filter((loan) => {
    if (loanFilter === "active" && loan.returned) return false;
    if (loanFilter === "overdue" && !loan.is_overdue) return false;
    if (loanFilter === "returned" && !loan.returned) return false;

    if (!loanSearch.trim()) return true;
    const memberEmail =
      loan.member?.email ??
      members.find((m) => m.id === loan.member_id)?.email ??
      "";
    return `${getLoanBookTitle(loan)} ${getLoanMemberName(loan)} ${memberEmail}`
      .toLowerCase()
      .includes(loanSearch.toLowerCase());
  });

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Carregando Biblioteca Digital...
      </div>
    );
  }

  return (
    <>
      <Toaster position="top-right" richColors theme={isDark ? "dark" : "light"} />

      <Routes>
        {/* Catálogo público */}
        <Route
          path="/"
          element={
            <PublicCatalog
              books={books}
              loading={loading}
              isDark={isDark}
              onToggleTheme={toggleTheme}
              isAuthenticated={Boolean(user)}
              onOpenLogin={() => navigate("/login")}
              onOpenAdmin={handleOpenAdmin}
            />
          }
        />

        {/* Login */}
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to={loginRedirectPath} replace />
            ) : (
              <LoginView
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onBack={() => navigate("/")}
                onLogin={handleLogin}
              />
            )
          }
        />

        {/* Rotas administrativas protegidas */}
        <Route
          element={
            user ? (
              <AdminShell
                user={user}
                isDark={isDark}
                seeding={seeding}
                booksCount={books.length}
                availableCount={availableBooks.length}
                membersCount={members.length}
                activeLoansCount={activeLoans.length}
                overdueLoansCount={overdueLoans.length}
                onToggleTheme={toggleTheme}
                onViewCatalog={() => navigate("/")}
                onSeed={handleSeed}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/login" state={{ from: location }} replace />
            )
          }
        >
          <Route
            path="/visao-geral"
            element={
              <OverviewTab
                books={books}
                loans={loans}
                loading={loading}
                sendingReminders={sendingReminders}
                onSendReminders={handleSendReminders}
                onReturnLoan={handleReturn}
                onOpenBooks={(filter) => {
                  setBookAvailability(filter);
                  navigate("/acervo");
                }}
                onOpenMembers={() => navigate("/leitores")}
                onOpenLoans={(filter) => {
                  setLoanFilter(filter);
                  navigate("/emprestimos");
                }}
                formatDate={formatDate}
                formatBRL={formatBRL}
                getLoanBookTitle={getLoanBookTitle}
                getLoanMemberName={getLoanMemberName}
              />
            }
          />

          <Route
            path="/acervo"
            element={
              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleBookSubmit}
                  className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {editingBookId ? "Editar livro" : "Novo livro"}
                  </h2>
                  <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                    ISBNs válidos carregam a capa automaticamente.
                  </p>

                  <div className="space-y-3">
                    <input
                      placeholder="Título do livro"
                      value={bookForm.title}
                      onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                      required
                      className={inputClass}
                    />
                    <input
                      placeholder="Autor"
                      value={bookForm.author}
                      onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                      required
                      className={inputClass}
                    />
                    <input
                      placeholder="ISBN (mínimo 10 caracteres)"
                      value={bookForm.isbn}
                      onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                      required
                      className={inputClass}
                    />
                    <input
                      placeholder="Ano de publicação (opcional)"
                      type="number"
                      value={bookForm.year}
                      onChange={(e) => setBookForm({ ...bookForm, year: e.target.value })}
                      className={inputClass}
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
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>

                <div className="space-y-4 lg:col-span-8">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="absolute top-3 left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                      <input
                        placeholder="Buscar por título, autor ou ISBN..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                      />
                    </div>
                    <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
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
                              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {loading ? (
                    <p className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
                      Carregando acervo...
                    </p>
                  ) : filteredBooks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        Nenhum livro encontrado
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {SHOW_DEMO_SEED
                          ? 'Cadastre um livro ao lado ou clique em "Carregar dados de demo" no topo.'
                          : "Cadastre um novo livro usando o formulário ao lado."}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredBooks.map((book) => (
                        <div
                          key={book.id}
                          className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                        >
                          <BookCover isbn={book.isbn} title={book.title} />

                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                                  {book.title}
                                </h3>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                    book.available
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                                      : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                                  }`}
                                >
                                  {book.available ? "Disponível" : "Emprestado"}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                                {book.author} {book.year ? `· ${book.year}` : ""}
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                                ISBN {book.isbn}
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                              {book.available ? (
                                <button
                                  onClick={() => setSelectedBookForLoan(book)}
                                  className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                                >
                                  Emprestar
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                  Em circulação
                                </span>
                              )}

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => startEditBook(book)}
                                  title="Editar livro"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => setPendingDelete({ type: "book", item: book })}
                                  title="Excluir livro"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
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
            }
          />

          <Route
            path="/leitores"
            element={
              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleMemberSubmit}
                  className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {editingMemberId ? "Editar leitor" : "Novo leitor"}
                  </h2>
                  <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                    Cadastre leitores habilitados a retirar exemplares.
                  </p>

                  <div className="space-y-3">
                    <input
                      placeholder="Nome completo"
                      value={memberForm.name}
                      onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                      required
                      className={inputClass}
                    />
                    <input
                      placeholder="E-mail"
                      type="email"
                      value={memberForm.email}
                      onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                      required
                      className={inputClass}
                    />
                    <input
                      placeholder="Telefone (opcional)"
                      value={memberForm.phone}
                      onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                      className={inputClass}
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
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>

                <div className="space-y-4 lg:col-span-8">
                  <div className="relative">
                    <Search className="absolute top-3 left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <input
                      placeholder="Buscar por nome, e-mail ou telefone..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                    />
                  </div>

                  {filteredMembers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {members.length === 0
                          ? "Nenhum leitor cadastrado"
                          : "Nenhum leitor encontrado"}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredMembers.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {member.name}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {member.email}
                              </p>
                              {member.phone && (
                                <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                  {member.phone}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => startEditMember(member)}
                              title="Editar leitor"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setPendingDelete({ type: "member", item: member })}
                              title="Excluir leitor"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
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
            }
          />

          <Route
            path="/emprestimos"
            element={
              <section className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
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
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSendReminders}
                    disabled={sendingReminders}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Mail className="h-4 w-4" />
                    {sendingReminders ? "Enviando..." : "Enviar lembretes"}
                  </button>
                </div>

                <div className="relative">
                  <Search className="absolute top-3 left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <input
                    placeholder="Buscar empréstimo por livro, leitor ou e-mail..."
                    value={loanSearch}
                    onChange={(e) => setLoanSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                  />
                </div>

                {filteredLoans.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Nenhum empréstimo neste filtro
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredLoans.map((loan) => {
                      const bookTitle = getLoanBookTitle(loan);
                      const memberName = getLoanMemberName(loan);

                      return (
                        <div
                          key={loan.id}
                          className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-2xs sm:flex-row sm:items-center ${
                            loan.is_overdue
                              ? "border-rose-200 bg-rose-50/30 dark:border-rose-500/30 dark:bg-rose-950/30"
                              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {bookTitle}
                              </h3>

                              {loan.returned ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                                  Devolvido em {formatDate(loan.return_date)}
                                </span>
                              ) : loan.is_overdue ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  Atrasado ({loan.days_overdue}d) · Multa{" "}
                                  {formatBRL(loan.fine_amount)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
                                  <Clock className="h-3 w-3" />
                                  No prazo
                                </span>
                              )}

                              {loan.reminder_sent_at && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                  <Mail className="h-3 w-3" />
                                  Lembrete enviado em {formatDate(loan.reminder_sent_at)}
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              Leitor:{" "}
                              <strong className="font-medium text-slate-800 dark:text-slate-200">
                                {memberName}
                              </strong>{" "}
                              · Retirada: {formatDate(loan.loan_date)} · Prazo:{" "}
                              <strong className="text-slate-800 dark:text-slate-200">
                                {formatDate(loan.due_date)}
                              </strong>
                            </p>
                          </div>

                          {!loan.returned && (
                            <button
                              onClick={() => handleReturn(loan.id)}
                              className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 sm:self-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400"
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
            }
          />
        </Route>

        {/* Qualquer rota desconhecida volta para o catálogo público */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {user && (
        <>
          <LoanModal
            book={selectedBookForLoan}
            members={members}
            onClose={() => setSelectedBookForLoan(null)}
            onConfirm={handleConfirmLoan}
          />

          <ConfirmModal
            open={Boolean(pendingDelete)}
            title={pendingDelete?.type === "book" ? "Excluir livro" : "Excluir leitor"}
            description={
              pendingDelete?.type === "book"
                ? `Tem certeza que deseja remover "${pendingDelete.item.title}" do acervo? Essa ação não pode ser desfeita.`
                : `Tem certeza que deseja remover o leitor "${pendingDelete?.item?.name}"? Essa ação não pode ser desfeita.`
            }
            confirmLabel="Excluir"
            onClose={() => setPendingDelete(null)}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </>
  );
}

function AdminShell({
  user,
  isDark,
  seeding,
  booksCount,
  availableCount,
  membersCount,
  activeLoansCount,
  overdueLoansCount,
  onToggleTheme,
  onViewCatalog,
  onSeed,
  onLogout,
}) {
  return (
    <div className="min-h-screen bg-slate-50 pb-16 transition-colors duration-200 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Library className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Biblioteca Digital
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Painel administrativo
                {user?.name ? ` · ${user.name}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? "Ativar modo claro" : "Ativar modo noturno"}
              title={isDark ? "Ativar modo claro" : "Ativar modo noturno"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700 dark:hover:text-amber-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onViewCatalog}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Globe className="h-4 w-4" />
              Ver catálogo
            </button>

            {SHOW_DEMO_SEED && (
              <button
                onClick={onSeed}
                disabled={seeding}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
              >
                <Sparkles className="h-4 w-4" />
                {seeding ? "Carregando..." : "Carregar dados de demo"}
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              title="Sair do painel"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* KPIs */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <KpiCard label="Total no acervo" value={booksCount} icon={BookOpen} color="indigo" />
          <KpiCard label="Disponíveis" value={availableCount} icon={CheckCircle2} color="emerald" />
          <KpiCard label="Leitores" value={membersCount} icon={Users} color="sky" />
          <KpiCard
            label="Emprestados"
            value={activeLoansCount}
            icon={ArrowLeftRight}
            color="amber"
          />
          <KpiCard label="Em atraso" value={overdueLoansCount} icon={AlertTriangle} color="rose" />
        </section>

        {/* Navegação por URL */}
        <nav className="mt-7 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <TabLink to="/visao-geral" icon={LayoutDashboard} label="Visão geral" />
          <TabLink to="/acervo" icon={BookOpen} label="Acervo" count={booksCount} />
          <TabLink to="/leitores" icon={Users} label="Leitores" count={membersCount} />
          <TabLink
            to="/emprestimos"
            icon={ArrowLeftRight}
            label="Empréstimos"
            count={activeLoansCount}
            alertCount={overdueLoansCount}
          />
        </nav>

        <Outlet />
      </main>
    </div>
  );
}

function KpiCard({ label, value, icon: Icon, color }) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        <div className={`rounded-lg p-1.5 ${styles[color]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function TabLink({ to, icon: Icon, label, count, alertCount = 0 }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
          isActive
            ? "bg-indigo-600 text-white shadow-2xs"
            : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="h-4 w-4" />
          {label}
          {typeof count === "number" && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                isActive
                  ? "bg-indigo-500 text-white"
                  : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {count}
            </span>
          )}
          {alertCount > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {alertCount}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}