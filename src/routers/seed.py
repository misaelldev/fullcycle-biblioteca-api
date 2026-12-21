from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src import models
from src.database import get_db

router = APIRouter(prefix="/seed", tags=["seed"])

SAMPLE_BOOKS = [
    {
        "title": "Clean Code",
        "author": "Robert C. Martin",
        "isbn": "9780132350884",
        "year": 2008,
    },
    {
        "title": "Designing Data-Intensive Applications",
        "author": "Martin Kleppmann",
        "isbn": "9781449373320",
        "year": 2017,
    },
    {
        "title": "The Pragmatic Programmer",
        "author": "Andrew Hunt, David Thomas",
        "isbn": "9780135957059",
        "year": 2019,
    },
    {
        "title": "Domain-Driven Design",
        "author": "Eric Evans",
        "isbn": "9780321125217",
        "year": 2003,
    },
    {
        "title": "Refactoring",
        "author": "Martin Fowler",
        "isbn": "9780134757599",
        "year": 2018,
    },
    {
        "title": "1984",
        "author": "George Orwell",
        "isbn": "9780451524935",
        "year": 1949,
    },
    {
        "title": "Dune",
        "author": "Frank Herbert",
        "isbn": "9780441172719",
        "year": 1965,
    },
    {
        "title": "O Hobbit",
        "author": "J.R.R. Tolkien",
        "isbn": "9780547928227",
        "year": 1937,
    },
]

SAMPLE_MEMBERS = [
    {"name": "Ana Clara Mendes", "email": "ana.mendes@exemplo.com", "phone": "(85) 99123-4567"},
    {"name": "Lucas Ferreira", "email": "lucas.ferreira@exemplo.com", "phone": "(85) 99876-5432"},
    {"name": "Mariana Costa", "email": "mariana.costa@exemplo.com", "phone": "(11) 98765-1234"},
    {"name": "Rafael Oliveira", "email": "rafael.oliveira@exemplo.com", "phone": "(21) 99654-3210"},
]


@router.post("/", status_code=201)
def seed_database(db: Session = Depends(get_db)):
    created_books = []
    for item in SAMPLE_BOOKS:
        book = db.query(models.Book).filter(models.Book.isbn == item["isbn"]).first()
        if not book:
            book = models.Book(**item)
            db.add(book)
            db.flush()
        created_books.append(book)

    created_members = []
    for item in SAMPLE_MEMBERS:
        member = db.query(models.Member).filter(models.Member.email == item["email"]).first()
        if not member:
            member = models.Member(**item)
            db.add(member)
            db.flush()
        created_members.append(member)

    db.commit()

    # Cria cenários variados de empréstimo apenas se ainda não houver empréstimos
    if db.query(models.Loan).count() == 0 and len(created_books) >= 3 and len(created_members) >= 3:
        now = datetime.now(UTC)

        # 1. Empréstimo ativo dentro do prazo
        active_loan = models.Loan(
            book_id=created_books[0].id,
            member_id=created_members[0].id,
            loan_date=now - timedelta(days=2),
            due_date=now + timedelta(days=5),
            returned=False,
        )
        created_books[0].available = False

        # 2. Empréstimo atrasado (para demonstrar alerta e multa)
        overdue_loan = models.Loan(
            book_id=created_books[1].id,
            member_id=created_members[1].id,
            loan_date=now - timedelta(days=11),
            due_date=now - timedelta(days=4),
            returned=False,
        )
        created_books[1].available = False

        # 3. Empréstimo já devolvido
        returned_loan = models.Loan(
            book_id=created_books[2].id,
            member_id=created_members[2].id,
            loan_date=now - timedelta(days=15),
            due_date=now - timedelta(days=8),
            return_date=now - timedelta(days=9),
            returned=True,
        )

        db.add_all([active_loan, overdue_loan, returned_loan])
        db.commit()

    return {"message": "Dados de demonstração carregados com sucesso"}
