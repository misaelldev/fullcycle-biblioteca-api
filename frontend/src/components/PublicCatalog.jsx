import { useState } from "react";
import {
  Library,
  Search,
  Sun,
  Moon,
  LogIn,
  LayoutDashboard,
  BookOpen,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { BookCover } from "./BookCover";

export function PublicCatalog({
  books,
  loading,
  isDark,
  onToggleTheme,
  isAuthenticated,
  onOpenLogin,
  onOpenAdmin,
}) {
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState("all");

  const availableCount = books.filter((b) => b.available).length;
  const loanedCount = books.length - availableCount;

  const filteredBooks = books.filter((book) => {
    const matchesSearch = `${book.title} ${book.author} ${book.isbn}`
      .toLowerCase()
      .includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (availability === "available") return book.available;
    if (availability === "loaned") return !book.available;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-16 transition-colors duration-200 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Library className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Biblioteca Digital
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consulta pública do acervo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? "Ativar modo claro" : "Ativar modo noturno"}
              title={isDark ? "Ativar modo claro" : "Ativar modo noturno"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700 dark:hover:text-amber-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <LayoutDashboard className="h-4 w-4" />
                Ir para o painel
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <LogIn className="h-4 w-4" />
                Entrar no painel
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {/* Hero */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <BookOpen className="h-3.5 w-3.5" />
                Catálogo aberto
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
                Consulte os títulos disponíveis no acervo
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Pesquise por título, autor ou ISBN para conferir a disponibilidade em tempo real.
                A gestão de leitores e empréstimos é restrita à administração.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:min-w-[330px]">
              <StatTile label="Acervo" value={books.length} icon={BookOpen} color="indigo" />
              <StatTile
                label="Disponíveis"
                value={availableCount}
                icon={CheckCircle2}
                color="emerald"
              />
              <StatTile label="Emprestados" value={loanedCount} icon={Clock} color="amber" />
            </div>
          </div>
        </section>

        {/* Busca e filtro */}
        <section className="mt-7 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-3 left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              placeholder="Buscar no catálogo por título, autor ou ISBN..."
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
                type="button"
                onClick={() => setAvailability(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  availability === f.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        {/* Grade de livros */}
        <section className="mt-6">
          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
              Carregando catálogo...
            </p>
          ) : filteredBooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {books.length === 0
                  ? "Nenhum livro cadastrado no acervo ainda"
                  : "Nenhum título encontrado para essa busca"}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {books.length === 0
                  ? "Acesse o painel administrativo para começar a cadastrar exemplares."
                  : "Tente limpar o filtro ou pesquisar outro termo."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredBooks.map((book) => (
                <article
                  key={book.id}
                  className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                >
                  <BookCover isbn={book.isbn} title={book.title} />

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {book.title}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-400">
                        {book.author}
                        {book.year ? ` · ${book.year}` : ""}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        ISBN {book.isbn}
                      </p>
                    </div>

                    <div className="mt-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          book.available
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                        }`}
                      >
                        {book.available ? "Disponível" : "Emprestado"}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function StatTile({ label, value, icon: Icon, color }) {
  const styles = {
    indigo: "text-indigo-600 dark:text-indigo-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-600 dark:text-amber-400",
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-center dark:border-slate-800 dark:bg-slate-950/60">
      <Icon className={`mx-auto h-4 w-4 ${styles[color]}`} />
      <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}