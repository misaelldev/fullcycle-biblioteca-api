# Relatório de Desempenho — Smoke Test (k6)

Medição real executada com **k6** via Docker contra a API em container local para validar estabilidade, taxa de erro e latência no percentil 95 (`p95`).

## Ambiente e configuração

- **Data da medição:** 18/12/2026
- **Cenário:** `docs/smoke_test.js` (`10` VUs constantes por `30s`, `sleep(0.5)` por iteração)
- **Execução:** `grafana/k6` em container Docker apontando para `[http://host.docker.internal:8000](http://host.docker.internal:8000)` (API FastAPI + PostgreSQL em Docker Desktop)
- **Endpoints exercitados:** `POST /seed/` (uma vez no `setup()`), `GET /`, `GET /books/`, `GET /books/?search=Tolkien`, `GET /members/`, `GET /loans/`, `GET /loans/?status=overdue` e `GET /metrics`

### Comando utilizado

```bash
docker run --rm -v "${PWD}/docs:/scripts" -e BASE_URL=http://host.docker.internal:8000 grafana/k6 run /scripts/smoke_test.js
```

## Thresholds definidos

| Métrica | Meta | Resultado | Status |
|---|---|---|---|
| `http_req_failed` | `< 1%` | `0.00%` (0 / 2500) | Aprovado |
| `http_req_duration` | `p(95) < 200ms` | `93.41ms` | Aprovado |

## Resultados obtidos

- **Duração total:** `30.6s` (357 iterações completas, 0 interrompidas)
- **Requisições totais (`http_reqs`):** `2500` (`81.72 req/s`)
- **Checks aprovados:** `2500 / 2500` (`100.00%`)
- **Falhas HTTP (`http_req_failed`):** `0 / 2500` (`0.00%`)
- **Tráfego de rede:** `5.4 MB` recebidos (`175 kB/s`) · `227 kB` enviados (`7.4 kB/s`)

### Latência (`http_req_duration`)

| Mín | Mediana | Média | p(90) | p(95) | Máx |
|---|---|---|---|---|---|
| `5.75ms` | `46.71ms` | `49.21ms` | `80.95ms` | `93.41ms` | `256.97ms` |

### Duração por iteração (`iteration_duration`, inclui `sleep(0.5)`)

| Mín | Mediana | Média | p(90) | p(95) | Máx |
|---|---|---|---|---|---|
| `577.93ms` | `839.75ms` | `847.74ms` | `981.42ms` | `1.03s` | `1.4s` |

## Checks individuais

- `POST /seed/` → 200 ou 201 (`1x` no `setup()`)
- `GET /` → 200
- `GET /books/` → 200 com itens
- `GET /books/?search=Tolkien` → 200
- `GET /members/` → 200
- `GET /loans/` → 200
- `GET /loans/?status=overdue` → 200
- `GET /metrics` → 200 (expõe `http_requests_total`)

## Limitações e próximos passos

- Este é um **smoke test em ambiente local** (Docker Desktop, instância única da API), útil como linha de base — não substitui um teste de carga/stress distribuído em ambiente semelhante à produção.
- O resumo padrão do k6 exibe até `p(95)`; para análises mais finas sob alta concorrência, vale configurar `--summary-trend-stats` incluindo `p(99)` e medir também rotas de escrita (`POST /loans/` e devoluções).