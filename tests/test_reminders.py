from datetime import UTC, datetime, timedelta

from src.models import Book, Loan, Member


def _create_loan_due_soon(db_session, email: str = "leitor@teste.com", days_from_now: int = 1):
    book = Book(title="Clean Architecture", author="Robert C. Martin", isbn=f"978-{email}")
    member = Member(name="Leitor Teste", email=email)
    db_session.add_all([book, member])
    db_session.commit()
    db_session.refresh(book)
    db_session.refresh(member)

    loan = Loan(
        book_id=book.id,
        member_id=member.id,
        due_date=datetime.now(UTC) + timedelta(days=days_from_now),
        returned=False,
    )
    db_session.add(loan)
    db_session.commit()
    db_session.refresh(loan)
    return loan


def test_send_due_reminders_success_and_no_resend(client, db_session, monkeypatch):
    _create_loan_due_soon(db_session, email="sucesso@teste.com", days_from_now=1)

    monkeypatch.setattr(
        "src.routers.loans.send_due_reminder_email",
        lambda **kwargs: True,
    )

    first_res = client.post("/loans/reminders/send")
    assert first_res.status_code == 200
    assert first_res.json()["sent"] == 1
    assert first_res.json()["skipped"] == 0

    # Segunda chamada não deve reenviar para o mesmo empréstimo
    second_res = client.post("/loans/reminders/send")
    assert second_res.status_code == 200
    assert second_res.json()["checked"] == 0
    assert second_res.json()["sent"] == 0


def test_send_due_reminders_skipped_keeps_pending(client, db_session, monkeypatch):
    _create_loan_due_soon(db_session, email="falha@teste.com", days_from_now=1)

    monkeypatch.setattr(
        "src.routers.loans.send_due_reminder_email",
        lambda **kwargs: False,
    )

    res = client.post("/loans/reminders/send")
    assert res.status_code == 200
    assert res.json()["checked"] == 1
    assert res.json()["sent"] == 0
    assert res.json()["skipped"] == 1
