# Biblioteca — sistema full stack de gerenciamento de biblioteca

Sistema web para gerenciar o acervo de uma biblioteca: cadastro de livros e
membros, controle de empréstimos e devoluções, com status de disponibilidade
em tempo real.

**Stack:** Python · FastAPI · SQLAlchemy · Pydantic · React (Vite) · Docker · Pytest · GitHub Actions

> **Sobre a origem do projeto:** a API nasceu como trabalho do curso de
> Engenharia de Software da FullCycle. Em dezembro de 2026, evoluí o projeto
> por conta própria: construí o front-end em React e transformei o back-end
> de curso em um sistema completo e demonstrável, de ponta a ponta.

<!-- TODO terça 15/12: inserir print da tela de livros aqui -->
<!-- ![Tela de livros](docs/print-livros.png) -->

## Funcionalidades

- **Livros** — listagem com busca, cadastro e selo de disponibilidade
  (disponível/emprestado)
- **Membros** — listagem e cadastro de leitores
- **Empréstimos** — novo empréstimo (só livros disponíveis), lista com
  status e devolução com um clique
- **Regras de negócio na API** — ISBN único, e-mail de membro único e livro
  emprestado não pode ser emprestado de novo (erros retornam `{detail: ...}`
  e são exibidos na tela)

## Como rodar

### Back-end (API)

```bash
git clone https://github.com/misaelldev/fullcycle-biblioteca-api.git
cd fullcycle-biblioteca-api
cp .env.example .env
docker compose up --build
```

API em `http://localhost:8000` · documentação interativa em
`http://localhost:8000/docs`.

Sem Docker, com as dependências Python instaladas:

```bash
uvicorn src.main:app --reload --port 8000
```

Sem `DATABASE_URL` definida, a API usa SQLite local — dá para desenvolver
sem subir o Postgres.

### Front-end (React)

O front fica na pasta `frontend/` deste mesmo repositório. Com a API
rodando, em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Front em `http://localhost:5173`, consumindo a API em `localhost:8000`
(CORS liberado para essa origem). Para apontar para outra URL de API,
defina `VITE_API_URL` em `frontend/.env`.

## Endpoints principais

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/books/` | Cadastra livro (`title`, `author`, `isbn` ≥ 10 caracteres, `year` opcional) |
| `GET` | `/books/` | Lista livros (aceita `skip`/`limit`), com `available` |
| `GET` | `/books/{id}` | Detalhe de um livro |
| `POST` | `/members/` | Cadastra membro (`name`, `email`, `phone` opcional) |
| `GET` | `/members/` | Lista membros |
| `POST` | `/loans/` | Novo empréstimo (`book_id`, `member_id`); marca o livro como indisponível |
| `POST` | `/loans/{id}/return` | Registra devolução e libera o livro |
| `GET` | `/loans/` | Lista empréstimos com status |

## Testes

```bash
pytest
```

CI no GitHub Actions roda a suíte a cada push.

## Variáveis de ambiente

Veja `.env.example`: `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`,
`POSTGRES_DB`.

## Limitações conhecidas / próximos passos

- Sem autenticação (escopo deliberado desta versão)
- Sem edição/exclusão de livros e membros ainda
- Busca da listagem é feita no front-end
- Próximos passos: autenticação, `DELETE /books/{id}`, paginação na tela e deploy

## Autor

Misael Alves de Souza — [GitHub](https://github.com/misaelldev) ·
[LinkedIn](https://www.linkedin.com/in/misael-souza-277940254)
