from datetime import timedelta
from fastapi.testclient import TestClient

from src.models import Loan


def _create_book(client, isbn="1111111111111"):
    return client.post("/books/", json={
        "title": "Livro", "author": "Autor", "isbn": isbn, "year": 2020
    }).json()


def _create_member(client, email="m@test.com"):
    return client.post("/members/", json={
        "name": "Membro", "email": email
    }).json()


def test_create_loan(client):
    book = _create_book(client)
    member = _create_member(client)
    response = client.post("/loans/", json={
        "book_id": book["id"],
        "member_id": member["id"]
    })
    assert response.status_code == 201
    data = response.json()
    assert data["returned"] is False
    assert data["is_overdue"] is False
    assert data["days_overdue"] == 0
    assert data["fine_amount"] == 0


def test_create_loan_custom_days_and_validation(client):
    book = _create_book(client, isbn="2222222222222")
    member = _create_member(client, email="days@test.com")

    assert client.post("/loans/", json={
        "book_id": book["id"], "member_id": member["id"], "days": 0
    }).status_code == 422
    assert client.post("/loans/", json={
        "book_id": book["id"], "member_id": member["id"], "days": 61
    }).status_code == 422

    ok = client.post("/loans/", json={
        "book_id": book["id"], "member_id": member["id"], "days": 14
    })
    assert ok.status_code == 201
    assert ok.json()["due_date"] is not None


def test_loan_unavailable_book(client):
    book = _create_book(client)
    member = _create_member(client)
    client.post("/loans/", json={"book_id": book["id"], "member_id": member["id"]})
    response = client.post("/loans/", json={"book_id": book["id"], "member_id": member["id"]})
    assert response.status_code == 400


def test_return_loan(client):
    book = _create_book(client)
    member = _create_member(client)
    loan = client.post("/loans/", json={
        "book_id": book["id"], "member_id": member["id"]
    }).json()

    response = client.post(f"/loans/{loan['id']}/return")
    assert response.status_code == 200
    assert response.json()["returned"] is True

    # Livro volta a ficar disponível
    book_check = client.get(f"/books/{book['id']}").json()
    assert book_check["available"] is True

    # Devolver novamente deve ser bloqueado
    assert client.post(f"/loans/{loan['id']}/return").status_code == 400


def test_overdue_loan_fine_and_status_filters(client, db_session):
    book = _create_book(client, isbn="3333333333333")
    member = _create_member(client, email="atraso@test.com")
    loan = client.post("/loans/", json={
        "book_id": book["id"],
        "member_id": member["id"],
        "days": 7
    }).json()

    # Retrocede o vencimento em 11 dias -> 4 dias de atraso (R$ 8,00)
    loan_db = db_session.query(Loan).filter(Loan.id == loan["id"]).first()
    loan_db.due_date = loan_db.due_date - timedelta(days=11)
    db_session.commit()

    detail = client.get(f"/loans/{loan['id']}").json()
    assert detail["is_overdue"] is True
    assert detail["days_overdue"] == 4
    assert detail["fine_amount"] == 8.0

    assert len(client.get("/loans/?status=overdue").json()) == 1
    assert len(client.get("/loans/?status=active").json()) == 1
    assert len(client.get("/loans/?status=returned").json()) == 0

    # Após devolução, sai de atrasados e entra em devolvidos
    client.post(f"/loans/{loan['id']}/return")
    assert len(client.get("/loans/?status=overdue").json()) == 0
    assert len(client.get("/loans/?status=returned").json()) == 1


def test_list_loans(client: TestClient):
    response = client.get("/loans")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_get_loan_by_id(client: TestClient):
    book = _create_book(client, isbn="1234567890123")
    member = _create_member(client, email="t@t.com")
    loan = client.post("/loans/", json={
        "book_id": book["id"],
        "member_id": member["id"]
    }).json()

    response = client.get(f"/loans/{loan['id']}")
    assert response.status_code == 200
    assert response.json()["id"] == loan["id"]


def test_get_loan_not_found(client: TestClient):
    response = client.get("/loans/9999")
    assert response.status_code == 404