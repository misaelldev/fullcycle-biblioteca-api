Aqui está o **`README.md`** pronto para copiar e colar na raiz do projeto (já com os links dos prints ativados):

```markdown
# Biblioteca Digital — sistema full stack de gerenciamento de acervo

Sistema web para gerenciar o acervo de uma biblioteca: cadastro de livros e leitores, capas automáticas via ISBN, controle de empréstimos, prazos de devolução, alertas de atraso com cálculo de multa e carga de dados de demonstração com um clique.

**Stack:** Python · FastAPI · SQLAlchemy · Pydantic v2 · PostgreSQL · React (Vite) · Tailwind CSS · Nginx · Docker Compose · Pytest · GitHub Actions

> **Sobre a origem do projeto:** a API nasceu como trabalho do curso de Engenharia de Software da FullCycle. Em dezembro de 2026, evoluí o projeto por conta própria: construí o front-end em React + Tailwind CSS, adicionei regras reais de negócio (prazos, atrasos, multas, CRUD completo e capas via Open Library) e containerizei a aplicação de ponta a ponta.

![Acervo com capas](docs/print-acervo.png)
![Empréstimos e atrasos](docs/print-emprestimos.png)

## Funcionalidades

- **Acervo (Livros)** — grid responsivo com capas carregadas automaticamente via ISBN (Open Library Covers API), busca na API por título/autor/ISBN, filtro por disponibilidade, cadastro, edição, exclusão protegida e botão **Emprestar** direto no card.
- **Leitores (Membros)** — listagem, busca, cadastro, edição e exclusão com trava de integridade.
- **Empréstimos e Devoluções** — modal rápido de empréstimo com prazo configurável (7, 14 ou 30 dias), filtros (`Todos`, `Em andamento`, `Atrasados`, `Devolvidos`), badge de atraso e cálculo automático de multa (`R$ 2,00/dia`) em tempo real.
- **Dados de demonstração (`POST /seed/`)** — botão no topo da interface que popula o banco de forma idempotente com 8 livros reais (com capas), 4 leitores e 3 cenários de empréstimo (no prazo, atrasado e devolvido).
- **Regras de negócio e integridade na API** — ISBN e e-mail únicos, livro emprestado não pode ser emprestado novamente, e exclusões de livros/membros com empréstimo ativo ou histórico são bloqueadas com HTTP `400`.

## Como rodar

### Opção 1 — Tudo via Docker Compose (recomendado)

```bash
git clone [https://github.com/misaelldev/fullcycle-biblioteca-api.git](https://github.com/misaelldev/fullcycle-biblioteca-api.git)
cd fullcycle-biblioteca-api
cp .env.example .env
docker compose up --build -d

```

* **Front-end (React + Nginx):** `http://localhost:5173`
* **API (FastAPI):** `http://localhost:8000`
* **Documentação interativa (Swagger):** `http://localhost:8000/docs`

### Opção 2 — Desenvolvimento local

**Back-end** (sem `DATABASE_URL`, usa SQLite local):

```bash
uvicorn src.main:app --reload --port 8000

```

**Front-end:**

```bash
cd frontend
npm install
npm run dev

```

Para apontar o front para outra URL de API, defina `VITE_API_URL` em `frontend/.env` (ou via `build.args` no `docker-compose.yml`).

## Endpoints principais

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/books/` | Cadastra livro (`title`, `author`, `isbn` ≥ 10 caracteres, `year` opcional) |
| `GET` | `/books/` | Lista livros (aceita `skip`, `limit`, `search`, `available`) |
| `GET` | `/books/{id}` | Detalhe de um livro |
| `PUT` | `/books/{id}` | Atualiza dados de um livro (parcial) |
| `DELETE` | `/books/{id}` | Remove livro (bloqueado se emprestado ou com histórico) |
| `POST` | `/members/` | Cadastra leitor (`name`, `email`, `phone` opcional) |
| `GET` | `/members/` | Lista leitores (aceita `skip`, `limit`, `search`) |
| `GET` | `/members/{id}` | Detalhe de um leitor |
| `PUT` | `/members/{id}` | Atualiza dados de um leitor (parcial) |
| `DELETE` | `/members/{id}` | Remove leitor (bloqueado se tiver empréstimos) |
| `POST` | `/loans/` | Novo empréstimo (`book_id`, `member_id`, `days` de 1 a 60) |
| `POST` | `/loans/{id}/return` | Registra devolução e libera o livro |
| `GET` | `/loans/` | Lista empréstimos com `book`, `member`, `is_overdue`, `days_overdue` e `fine_amount` (aceita `status=active |
| `POST` | `/seed/` | Popula dados de demonstração de forma idempotente |

## Testes

Com os containers ativos:

```bash
docker compose exec api pytest

```

Ou localmente com o ambiente virtual ativado:

```bash
pytest

```

O workflow do GitHub Actions (`.github/workflows/ci.yml`) executa a suíte automaticamente a cada push.

## Autor

Misael Alves de Souza — [GitHub](https://github.com/misaelldev) · [LinkedIn](https://www.linkedin.com/in/misael-souza-277940254)

```

```