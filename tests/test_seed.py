def test_seed_creates_demo_scenarios(client):
    response = client.post("/seed/")
    assert response.status_code in (200, 201)

    assert len(client.get("/books/").json()) == 8
    assert len(client.get("/members/").json()) == 4
    assert len(client.get("/loans/").json()) == 3
    assert len(client.get("/loans/?status=active").json()) == 2
    assert len(client.get("/loans/?status=returned").json()) == 1

    overdue = client.get("/loans/?status=overdue").json()
    assert len(overdue) == 1
    assert overdue[0]["is_overdue"] is True
    assert overdue[0]["days_overdue"] == 4
    assert overdue[0]["fine_amount"] == 8.0


def test_seed_is_idempotent(client):
    client.post("/seed/")
    second = client.post("/seed/")
    assert second.status_code in (200, 201)

    assert len(client.get("/books/").json()) == 8
    assert len(client.get("/members/").json()) == 4
    assert len(client.get("/loans/").json()) == 3
