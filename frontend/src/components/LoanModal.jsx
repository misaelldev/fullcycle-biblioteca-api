import { useState } from "react";
import { X, Calendar, UserCheck } from "lucide-react";

export function LoanModal({ book, members, onClose, onConfirm }) {
  const [memberId, setMemberId] = useState("");
  const [days, setDays] = useState(7);
  const [submitting, setSubmitting] = useState(false);

  if (!book) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!memberId) return;
    setSubmitting(true);
    try {
      await onConfirm({
        bookId: book.id,
        memberId: Number(memberId),
        days: Number(days),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs dark:bg-slate-950/75">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Novo Empréstimo
            </span>
            <h3 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
              {book.title}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{book.author}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <UserCheck className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              Leitor
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-indigo-400"
            >
              <option value="">Selecione um membro...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              Prazo de devolução
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[7, 14, 30].map((option) => (
                <button
                  type="button"
                  key={option}
                  onClick={() => setDays(option)}
                  className={`rounded-xl border py-2 text-sm font-medium transition ${
                    days === option
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/20 dark:text-indigo-300"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {option} dias
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || members.length === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Registrando..." : "Confirmar empréstimo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}