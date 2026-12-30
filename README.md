# Biblioteca Digital — sistema full stack de gerenciamento de acervo

Sistema web para gerenciar o acervo de uma biblioteca com **catálogo público** na página inicial, **painel administrativo protegido por JWT**, cadastro de livros e leitores, capas automáticas via ISBN, controle de empréstimos, alertas de atraso com cálculo de multa e envio de lembretes por e-mail.

**Stack:** Python · FastAPI · SQLAlchemy · Pydantic v2 · PostgreSQL · PyJWT · bcrypt · Structlog · Prometheus · React (Vite) · React Router · Tailwind CSS · Nginx · Docker Compose · Pytest · Ruff · GitHub Actions

> **Sobre a origem do projeto:** a API nasceu como trabalho do curso de Engenharia de Software do Geração Tech 4.0. Em dezembro de 2026, evoluí o projeto por conta própria: construí o front-end em React + Tailwind CSS, adicionei regras reais de negócio (prazos, atrasos, multas, lembretes por e-mail e capas via Open Library), autenticação JWT com catálogo público separado do painel administrativo, navegação por rotas com fallback SPA no Nginx e containerização de ponta a ponta.

![Catálogo público](docs/print-acervo.png)
![Login de acesso administrativo](docs/print-login.png)
![Visão geral](docs/print-visao-geral.png)

## Funcionalidades

- **Catálogo público (`/`)** — página inicial aberta para consulta de títulos, autores, anos e disponibilidade em tempo real, com capas automáticas via Open Library Covers API, sem expor dados de leitores ou ações administrativas.
- **Autenticação e controle de acesso (`/login`)** — login via JWT (`HS256`) com senha protegida por hash `bcrypt` + *salt*, verificação de sessão no boot (`GET /auth/me`), redirecionamento automático de volta para a rota protegida após o login e tratamento global de sessão expirada (`401`).
- **Visão geral administrativa (`/visao-geral`)** — dashboard acionável com empréstimos atrasados e multa acumulada, devolução rápida, vencimentos dos próximos 3 dias, taxa de circulação do acervo, atalhos e movimentações recentes.
- **Acervo (`/acervo`)** — grid responsivo com capas via ISBN, busca por título/autor/ISBN, filtro por disponibilidade, cadastro, edição, modal de confirmação antes de excluir (`ConfirmModal`) e botão **Emprestar** direto no card.
- **Leitores (`/leitores`)** — listagem, busca por nome/e-mail/telefone, cadastro, edição e exclusão com modal de confirmação e trava de integridade.
- **Empréstimos e lembretes por e-mail (`/emprestimos`)** — modal rápido com prazo configurável (7, 14 ou 30 dias), busca por livro/leitor/e-mail, filtros (`Todos`, `Em andamento`, `Atrasados`, `Devolvidos`), badge de atraso com cálculo de multa (`R$ 2,00/dia`), selo de **Lembrete enviado** (`reminder_sent_at`) e disparo manual de lembretes via SMTP com feedback por toast (Sonner) e trava contra reenvio duplicado.
- **Tema claro/escuro** — alternância persistida em `localStorage`.
- **Dados de demonstração (`POST /seed/`)** — popula o banco de forma idempotente; o botão na interface aparece apenas em desenvolvimento (`import.meta.env.DEV`) ou quando `VITE_ENABLE_SEED=true`.
- **Regras de negócio e integridade na API** — ISBN e e-mail únicos, livro emprestado não pode ser emprestado novamente, exclusões de livros/membros com empréstimo ativo ou histórico retornam HTTP `400`, e rotas administrativas exigem `role=admin` (HTTP `401`/`403`).
- **Observabilidade** — logs estruturados em JSON com `structlog`, `X-Request-ID` em cada requisição e métricas Prometheus expostas em `GET /metrics`.

## Rotas do front-end

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `/` | Público | Catálogo aberto com busca e filtro de disponibilidade |
| `/login` | Público | Tela de login do administrador |
| `/visao-geral` | Admin (JWT) | Alertas de atraso, vencimentos próximos, taxa de circulação e histórico recente |
| `/acervo` | Admin (JWT) | CRUD de livros e criação rápida de empréstimos |
| `/leitores` | Admin (JWT) | CRUD e busca de leitores |
| `/emprestimos` | Admin (JWT) | Gestão de circulação, devoluções, selo e disparo de lembretes |

Rotas inexistentes redirecionam para `/`. Em produção no Docker, o `frontend/nginx.conf` usa `try_files $uri $uri/ /index.html;` para evitar erro `404` ao recarregar páginas internas.

## Como rodar

### Opção 1 — Tudo via Docker Compose (recomendado)

```bash
git clone [https://github.com/misaelldev/fullcycle-biblioteca-api.git](https://github.com/misaelldev/fullcycle-biblioteca-api.git)
cd fullcycle-biblioteca-api
cp .env.example .env
docker compose up --build -d
```

- **Front-end (React + Nginx):** `http://localhost:5173`
- **API (FastAPI):** `http://localhost:8000`
- **Documentação interativa (Swagger):** `http://localhost:8000/docs`
- **Métricas Prometheus:** `http://localhost:8000/metrics`

No primeiro boot, o administrador inicial é criado automaticamente com `ADMIN_EMAIL` e `ADMIN_PASSWORD` do `.env` (caso não altere, o padrão de desenvolvimento é `admin@biblioteca.local` / `admin123`).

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

## Configuração do `.env`

Use o `.env.example` como base. Os grupos principais são:

- **JWT e admin inicial** — `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `JWT_EXPIRE_MINUTES`, `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Em produção, gere uma chave forte com:
  ```bash
  python -c "import secrets; print(secrets.token_urlsafe(32))"
  ```
- **E-mail (SMTP Gmail, opcional)** — preencha `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (use uma **Senha de App** da conta Google), `SMTP_FROM` e `REMINDER_DAYS_BEFORE`. Sem credenciais, o envio apenas registra log sem interromper a aplicação.
- **Botão de seed no front-end** — oculto em builds de produção; em ambiente local (`npm run dev`) aparece automaticamente. Se quiser exibi-lo também no build do Docker, exponha `ARG VITE_ENABLE_SEED` / `ENV VITE_ENABLE_SEED` no `frontend/Dockerfile` e passe em `build.args` no `docker-compose.yml`.

## Endpoints principais

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/` | Público | Mensagem de status da API |
| `GET` | `/metrics` | Público | Métricas no formato Prometheus |
| `POST` | `/auth/login` | Público | Autentica via JSON (`email`, `password`) e retorna token JWT (`bearer`) |
| `GET` | `/auth/me` | JWT | Retorna dados do usuário autenticado |
| `GET` | `/books/` | Público | Lista livros (aceita `skip`, `limit`, `search`, `available`) |
| `GET` | `/books/{id}` | Público | Detalhe de um livro |
| `POST` | `/books/` | Admin (JWT) | Cadastra livro (`title`, `author`, `isbn` ≥ 10 caracteres, `year` opcional) |
| `PUT` | `/books/{id}` | Admin (JWT) | Atualiza dados de um livro (parcial) |
| `DELETE` | `/books/{id}` | Admin (JWT) | Remove livro (bloqueado se emprestado ou com histórico) |
| `POST` | `/members/` | Admin (JWT) | Cadastra leitor (`name`, `email`, `phone` opcional) |
| `GET` | `/members/` | Admin (JWT) | Lista leitores (aceita `skip`, `limit`, `search`) |
| `GET` | `/members/{id}` | Admin (JWT) | Detalhe de um leitor |
| `PUT` | `/members/{id}` | Admin (JWT) | Atualiza dados de um leitor (parcial) |
| `DELETE` | `/members/{id}` | Admin (JWT) | Remove leitor (bloqueado se tiver empréstimos) |
| `POST` | `/loans/` | Admin (JWT) | Novo empréstimo (`book_id`, `member_id`, `days` de 1 a 60) |
| `POST` | `/loans/{id}/return` | Admin (JWT) | Registra devolução e libera o livro |
| `GET` | `/loans/` | Admin (JWT) | Lista empréstimos com `book`, `member`, `is_overdue`, `days_overdue`, `fine_amount` e `reminder_sent_at` (aceita filtro por `status`, `skip` e `limit`) |
| `POST` | `/loans/reminders/send` | Admin (JWT) | Dispara lembretes por e-mail para empréstimos na janela `REMINDER_DAYS_BEFORE` |
| `POST` | `/seed/` | Admin (JWT) | Popula dados de demonstração de forma idempotente |

## Testes e lint

Com os containers ativos:

```bash
docker compose exec api pytest
docker compose exec api ruff check src tests
```

No front-end:

```bash
cd frontend
npm run lint
npm run build
```

Ou localmente com o ambiente virtual Python ativado:

```bash
pytest
```

A suíte cobre regras de livros, leitores, empréstimos, lembretes e autenticação/autorização (`tests/test_auth.py`), sendo executada automaticamente no GitHub Actions (`.github/workflows/ci.yml`) a cada push.

## Melhorias futuras

- Migrar armazenamento do JWT de `localStorage` para cookies `HttpOnly` + `Secure` + `SameSite`.
- Adicionar migrações de banco com **Alembic** em substituição ao `Base.metadata.create_all()`.
- Paginação e busca diretamente no servidor para Leitores e Empréstimos.
- Agendamento diário automático dos lembretes de vencimento (ex.: APScheduler ou cron job).
- Rate limiting em `POST /auth/login` e portal próprio para usuários com perfil `reader`.

## Autor

Misael Alves de Souza — [GitHub](https://github.com/misaelldev) · [LinkedIn](https://www.linkedin.com/in/misael-souza-277940254)