import smtplib
from datetime import date
from email.message import EmailMessage

import structlog

from src.config import settings

logger = structlog.get_logger()


def send_due_reminder_email(
    to_email: str,
    member_name: str,
    book_title: str,
    due_date: date,
) -> bool:
    """Envia lembrete de devolução via SMTP (Gmail). Retorna True se enviado."""
    if not settings.smtp_user or not settings.smtp_password:
        logger.info(
            "email_reminder_skipped_no_smtp",
            to_email=to_email,
            book_title=book_title,
            due_date=str(due_date),
        )
        return False

    due_str = due_date.strftime("%d/%m/%Y")
    sender = settings.smtp_from or settings.smtp_user

    msg = EmailMessage()
    msg["Subject"] = f"Lembrete de devolução: {book_title}"
    msg["From"] = f"Biblioteca Digital <{sender}>"
    msg["To"] = to_email

    msg.set_content(
        f"Olá, {member_name}!\n\n"
        f"O prazo de devolução do livro \"{book_title}\" está próximo: {due_str}.\n"
        f"Devolva até essa data para evitar multa (R$ 2,00/dia de atraso).\n\n"
        f"Biblioteca Digital"
    )

    msg.add_alternative(
        f"""\
        <html>
          <body style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5;">
            <h2 style="color: #4f46e5;">Lembrete de devolução</h2>
            <p>Olá, <strong>{member_name}</strong>!</p>
            <p>
              O empréstimo do livro <strong>{book_title}</strong> vence em
              <strong>{due_str}</strong>.
            </p>
            <p style="color: #475569; font-size: 14px;">
              Devolva dentro do prazo para evitar multa diária de R$ 2,00.
            </p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b;">Biblioteca Digital</p>
          </body>
        </html>
        """,
        subtype="html",
    )

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)

        logger.info(
            "email_reminder_sent",
            to_email=to_email,
            book_title=book_title,
            due_date=str(due_date),
        )
        return True
    except Exception:
        logger.exception(
            "email_reminder_failed",
            to_email=to_email,
            book_title=book_title,
        )
        return False
