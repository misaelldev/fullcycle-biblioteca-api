import { useState } from "react";
import { BookOpen } from "lucide-react";

export function BookCover({ isbn, title }) {
  const [failed, setFailed] = useState(false);
  const cleanIsbn = (isbn || "").replace(/[^0-9X]/gi, "");
  const coverUrl = `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-M.jpg?default=false`;

  if (!cleanIsbn || failed) {
    return (
      <div className="flex h-28 w-20 shrink-0 flex-col items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-blue-700 p-2 text-center text-white shadow-sm">
        <BookOpen className="mb-1 h-5 w-5 opacity-90" />
        <span className="line-clamp-2 text-[10px] font-medium leading-tight opacity-90">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={coverUrl}
      alt={`Capa de ${title}`}
      onError={() => setFailed(true)}
      className="h-28 w-20 shrink-0 rounded-lg border border-slate-200 object-cover shadow-sm"
    />
  );
}