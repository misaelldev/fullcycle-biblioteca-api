from fastapi.testclient import TestClient


def test_create_member(client):
    response = client.post(
        "/members/", json={"name": "Misael", "email": "misael@test.com", "phone": "11999999999"}
    )
    assert response.status_code == 201
    assert response.json()["name"] == "Misael"


def test_create_member_duplicate_email(client):
    payload = {"name": "A", "email": "dup@test.com"}
    client.post("/members/", json=payload)
    response = client.post("/members/", json=payload)
    assert response.status_code == 400


def test_list_members(client: TestClient):
    response = client.get("/members")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_search_members(client):
    client.post("/members/", json={"name": "Mariana Costa", "email": "mariana@test.com"})
    client.post("/members/", json={"name": "Lucas Ferreira", "email": "lucas@test.com"})

    result = client.get("/members/?search=Mariana").json()
    assert len(result) == 1
    assert result[0]["email"] == "mariana@test.com"


def test_get_member_by_id(client: TestClient):
    member = client.post("/members/", json={"name": "T", "email": "t2@t.com"}).json()
    response = client.get(f"/members/{member['id']}")
    assert response.status_code == 200
    assert response.json()["id"] == member["id"]


def test_get_member_not_found(client: TestClient):
    response = client.get("/members/9999")
    assert response.status_code == 404


def test_update_member_partial(client):
    member = client.post(
        "/members/", json={"name": "João", "email": "joao@test.com", "phone": "85988880000"}
    ).json()

    response = client.put(f"/members/{member['id']}", json={"phone": "85999991111"})
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "João"
    assert data["email"] == "joao@test.com"
    assert data["phone"] == "85999991111"


def test_update_member_duplicate_email(client):
    client.post("/members/", json={"name": "A", "email": "a@test.com"})
    m2 = client.post("/members/", json={"name": "B", "email": "b@test.com"}).json()

    response = client.put(f"/members/{m2['id']}", json={"email": "a@test.com"})
    assert response.status_code == 400


def test_update_member_not_found(client):
    assert client.put("/members/9999", json={"name": "Novo"}).status_code == 404


def test_delete_member_without_loans(client):
    member = client.post(
        "/members/", json={"name": "Sem Empréstimo", "email": "sem@test.com"}
    ).json()

    response = client.delete(f"/members/{member['id']}")
    assert response.status_code in (200, 204)
    assert client.get(f"/members/{member['id']}").status_code == 404


def test_delete_member_with_loan_blocked(client):
    book = client.post(
        "/books/",
        json={"title": "Clean Code", "author": "Robert C. Martin", "isbn": "9780132350884"},
    ).json()
    member = client.post(
        "/members/", json={"name": "Com Empréstimo", "email": "com@test.com"}
    ).json()
    client.post("/loans/", json={"book_id": book["id"], "member_id": member["id"]})

    assert client.delete(f"/members/{member['id']}").status_code == 400


def test_delete_member_not_found(client):
    assert client.delete("/members/9999").status_code == 404
