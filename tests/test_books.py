def test_create_book(client):
    response = client.post(
        "/books/",
        json={
            "title": "Dom Casmurro",
            "author": "Machado de Assis",
            "isbn": "9788535902778",
            "year": 1899,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Dom Casmurro"
    assert data["available"] is True


def test_create_book_duplicate_isbn(client):
    payload = {"title": "Livro A", "author": "Autor A", "isbn": "1111111111111", "year": 2020}
    client.post("/books/", json=payload)
    response = client.post("/books/", json=payload)
    assert response.status_code == 400


def test_create_book_short_isbn(client):
    response = client.post(
        "/books/", json={"title": "Inválido", "author": "Autor", "isbn": "12345"}
    )
    assert response.status_code == 422


def test_list_books(client):
    client.post(
        "/books/", json={"title": "Livro 1", "author": "A1", "isbn": "1111111111111", "year": 2020}
    )
    client.post(
        "/books/", json={"title": "Livro 2", "author": "A2", "isbn": "2222222222222", "year": 2021}
    )
    response = client.get("/books/")
    assert response.status_code == 200
    assert len(response.json()) == 2


def test_search_and_filter_books(client):
    b1 = client.post(
        "/books/",
        json={
            "title": "O Hobbit",
            "author": "J.R.R. Tolkien",
            "isbn": "9780547928227",
            "year": 1937,
        },
    ).json()
    client.post(
        "/books/",
        json={"title": "Dune", "author": "Frank Herbert", "isbn": "9780441172719", "year": 1965},
    )
    member = client.post("/members/", json={"name": "Ana", "email": "ana@test.com"}).json()
    client.post("/loans/", json={"book_id": b1["id"], "member_id": member["id"]})

    assert len(client.get("/books/?search=Tolkien").json()) == 1
    assert len(client.get("/books/?search=9780441172719").json()) == 1
    assert len(client.get("/books/?available=true").json()) == 1
    assert len(client.get("/books/?available=false").json()) == 1


def test_get_book_not_found(client):
    response = client.get("/books/999")
    assert response.status_code == 404


def test_update_book_partial(client):
    book = client.post(
        "/books/",
        json={
            "title": "Título Antigo",
            "author": "Autor Original",
            "isbn": "1111111111111",
            "year": 2020,
        },
    ).json()

    response = client.put(f"/books/{book['id']}", json={"title": "Título Novo"})
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Título Novo"
    assert data["author"] == "Autor Original"
    assert data["isbn"] == "1111111111111"


def test_update_book_duplicate_isbn(client):
    client.post("/books/", json={"title": "A", "author": "A1", "isbn": "1111111111111"})
    b2 = client.post("/books/", json={"title": "B", "author": "B1", "isbn": "2222222222222"}).json()

    response = client.put(f"/books/{b2['id']}", json={"isbn": "1111111111111"})
    assert response.status_code == 400


def test_update_book_not_found(client):
    response = client.put("/books/9999", json={"title": "X"})
    assert response.status_code == 404


def test_delete_book_without_loans(client):
    book = client.post(
        "/books/", json={"title": "Descartável", "author": "Autor", "isbn": "3333333333333"}
    ).json()

    response = client.delete(f"/books/{book['id']}")
    assert response.status_code in (200, 204)
    assert client.get(f"/books/{book['id']}").status_code == 404


def test_delete_book_with_active_or_returned_loan_blocked(client):
    book = client.post(
        "/books/", json={"title": "Com Empréstimo", "author": "Autor", "isbn": "4444444444444"}
    ).json()
    member = client.post("/members/", json={"name": "Carlos", "email": "carlos@test.com"}).json()
    loan = client.post("/loans/", json={"book_id": book["id"], "member_id": member["id"]}).json()

    # Empréstimo ativo bloqueia exclusão
    assert client.delete(f"/books/{book['id']}").status_code == 400

    # Mesmo após devolução, histórico bloqueia exclusão
    client.post(f"/loans/{loan['id']}/return")
    assert client.delete(f"/books/{book['id']}").status_code == 400


def test_delete_book_not_found(client):
    assert client.delete("/books/9999").status_code == 404
