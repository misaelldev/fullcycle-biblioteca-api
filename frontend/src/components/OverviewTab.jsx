import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Mail,
  RotateCcw,
  Users,
} from "lucide-react";

function getDueMeta(dueDateStr) {
  const due = new Date(dueDateStr);
  const now = new Date();
  const startDue = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((startDue - startNow) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return { diffDays, label: "Vence hoje" };
  if (diffDays === 1) return { diffDays, label: "Vence amanhã" };
  return { diffDays, label: `Vence em ${diffDays} dias` };
}

export function OverviewTab({
  books,
  loans,
  loading,
  sendingReminders,
  onSendReminders,
  onReturnLoan,
  onOpenBooks,
  onOpenMembers,
  onOpenLoans,
  formatDate,
  formatBRL,
  getLoanBookTitle,
  getLoanMemberName,
}) {
  if (loading) {
    return (
      <p className="mt-8 py-12 text-center text-sm text-slate-400 dark:text-slate-500">
        Carregando visão geral...
      </p>
    );
  }

  const availableCount = books.filter((b) => b.available).length;
  const loanedBooksCount = books.length - availableCount;
  const occupancyRate =
    books.length > 0 ? Math.round((loanedBooksCount / books.length) * 100) : 0;

  const overdueLoans = loans
    .filter((l) => l.is_overdue)
    .sort((a, b) => b.days_overdue - a.days_overdue);

  const totalOverdueFines = overdueLoans.reduce(
    (sum, l) => sum + Number(l.fine_amount || 0),
    0
  );

  const upcomingLoans = loans
    .filter((l) => !l.returned && !l.is_overdue)
    .map((l) => ({ ...l, dueMeta: getDueMeta(l.due_date) }))
    .filter((l) => l.dueMeta.diffDays >= 0 && l.dueMeta.diffDays <= 3)
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

  const recentLoans = [...loans]
    .sort((a, b) => new Date(b.loan_date) - new Date(a.loan_date))
    .slice(0, 5);

  return (
    <section className="mt-6 space-y-6">
      {/* Alertas acionáveis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Empréstimos em atraso */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Atrasos pendentes
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {overdueLoans.length > 0
                    ? `${overdueLoans.length} item(ns) · Multa acumulada: ${formatBRL(totalOverdueFines)}`
                    : "Nenhum exemplar vencido"}
                </p>
              </div>
            </div>

            {overdueLoans.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenLoans("overdue")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                Ver todos
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {overdueLoans.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 dark:text-emerald-400" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Tudo em dia!
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Não há empréstimos em atraso no momento.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {overdueLoans.slice(0, 5).map((loan) => (
                <div
                  key={loan.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/40 p-3.5 sm:flex-row sm:items-center dark:border-rose-500/25 dark:bg-rose-950/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {getLoanBookTitle(loan)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {getLoanMemberName(loan)} · Venceu em {formatDate(loan.due_date)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                        {loan.days_overdue}d atraso · {formatBRL(loan.fine_amount)}
                      </span>
                      {loan.reminder_sent_at && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          <Mail className="h-3 w-3" />
                          {formatDate(loan.reminder_sent_at)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReturnLoan(loan.id)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 sm:self-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Devolver
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Vencimentos próximos */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Vencem em breve
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prazo nos próximos 3 dias
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSendReminders}
              disabled={sendingReminders}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Mail className="h-3.5 w-3.5" />
              {sendingReminders ? "Enviando..." : "Enviar lembretes"}
            </button>
          </div>

          {upcomingLoans.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Clock className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Nenhum vencimento próximo
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sem devoluções previstas para os próximos 3 dias.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {upcomingLoans.slice(0, 5).map((loan) => (
                <div
                  key={loan.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {getLoanBookTitle(loan)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {getLoanMemberName(loan)} · Prazo: {formatDate(loan.due_date)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                      {loan.dueMeta.label}
                    </span>
                    {loan.reminder_sent_at && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Mail className="h-3 w-3" />
                        Avisado
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resumo do acervo + Atividade recente */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Circulação e atalhos
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Taxa atual de exemplares emprestados
          </p>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-600 dark:text-slate-400">
                {loanedBooksCount} de {books.length} livro(s) em circulação
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {occupancyRate}%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
                style={{ width: `${occupancyRate}%` }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={() => onOpenBooks("available")}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Registrar novo empréstimo (livros disponíveis)
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onOpenBooks("all")}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Gerenciar acervo completo
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={onOpenMembers}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10"
            >
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Cadastrar ou consultar leitores
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Empréstimos recentes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Últimas movimentações registradas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLoans("all")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentLoans.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Nenhuma movimentação registrada ainda.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {recentLoans.map((loan) => (
                <div
                  key={loan.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {getLoanBookTitle(loan)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {getLoanMemberName(loan)} · Retirada: {formatDate(loan.loan_date)}
                    </p>
                  </div>

                  {loan.returned ? (
                    <span className="w-fit shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                      Devolvido
                    </span>
                  ) : loan.is_overdue ? (
                    <span className="w-fit shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                      Atrasado ({loan.days_overdue}d)
                    </span>
                  ) : (
                    <span className="w-fit shrink-0 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
                      No prazo
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}