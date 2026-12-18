def test_root_returns_request_id_header(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "Biblioteca API está rodando"}
    assert "x-request-id" in response.headers


def test_metrics_endpoint_exposes_prometheus_data(client):
    client.get("/books/")
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "http_requests_total" in response.text
    assert "http_request_duration_seconds" in response.text
