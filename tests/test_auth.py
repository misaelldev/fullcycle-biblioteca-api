from src.models import User
from src.security import hash_password


def _create_user(db_session, email: str, password: str, role: str = "admin"):
    user = User(
        name="Usuário Teste",
        email=email,
        hashed_password=hash_password(password),
        role=role,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_public_catalog_accessible_without_auth(anon_client):
    response = anon_client.get("/books/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_protected_routes_require_auth(anon_client):
    assert anon_client.get("/members/").status_code == 401
    assert anon_client.get("/loans/").status_code == 401
    assert anon_client.post("/loans/reminders/send").status_code == 401
    assert anon_client.post("/seed/").status_code == 401
    book_payload = {
        "title": "Clean Code",
        "author": "Robert C. Martin",
        "isbn": "9780132350884",
    }
    assert anon_client.post("/books/", json=book_payload).status_code == 401


def test_login_success_and_me(anon_client, db_session):
    _create_user(db_session, "biblio@test.local", "segredo123")

    login_resp = anon_client.post(
        "/auth/login",
        json={"email": "biblio@test.local", "password": "segredo123"},
    )
    assert login_resp.status_code == 200
    data = login_resp.json()
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "biblio@test.local"

    token = data["access_token"]
    me_resp = anon_client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "admin"


def test_login_invalid_password(anon_client, db_session):
    _create_user(db_session, "biblio@test.local", "segredo123")

    resp = anon_client.post(
        "/auth/login",
        json={"email": "biblio@test.local", "password": "errada"},
    )
    assert resp.status_code == 401


def test_me_rejects_invalid_token(anon_client):
    resp = anon_client.get(
        "/auth/me",
        headers={"Authorization": "Bearer token-invalido"},
    )
    assert resp.status_code == 401


def test_non_admin_cannot_access_admin_routes(anon_client, db_session):
    _create_user(db_session, "leitor@test.local", "segredo123", role="reader")

    login_resp = anon_client.post(
        "/auth/login",
        json={"email": "leitor@test.local", "password": "segredo123"},
    )
    token = login_resp.json()["access_token"]
    resp = anon_client.get(
        "/members/",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 403
