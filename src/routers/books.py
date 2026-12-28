from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from src import models, schemas
from src.database import get_db
from src.security import get_current_admin

router = APIRouter(prefix="/books", tags=["books"])


@router.post(
    "/",
    response_model=schemas.BookResponse,
    status_code=201,
    dependencies=[Depends(get_current_admin)],
)
def create_book(book: schemas.BookCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Book).filter(models.Book.isbn == book.isbn).first()
    if existing:
        raise HTTPException(status_code=400, detail="ISBN já cadastrado")
    db_book = models.Book(**book.model_dump())
    db.add(db_book)
    db.commit()
    db.refresh(db_book)
    return db_book


@router.get("/", response_model=list[schemas.BookResponse])
def list_books(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = Query(None, description="Busca por título, autor ou ISBN"),
    available: Optional[bool] = Query(None, description="Filtrar por disponibilidade"),
    db: Session = Depends(get_db),
):
    query = db.query(models.Book)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Book.title.ilike(term),
                models.Book.author.ilike(term),
                models.Book.isbn.ilike(term),
            )
        )
    if available is not None:
        query = query.filter(models.Book.available == available)
    return query.order_by(models.Book.id.desc()).offset(skip).limit(limit).all()


@router.get("/{book_id}", response_model=schemas.BookResponse)
def get_book(book_id: int, db: Session = Depends(get_db)):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livro não encontrado")
    return book


@router.put(
    "/{book_id}",
    response_model=schemas.BookResponse,
    dependencies=[Depends(get_current_admin)],
)
def update_book(
    book_id: int, payload: schemas.BookUpdate, db: Session = Depends(get_db)
):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livro não encontrado")

    update_data = payload.model_dump(exclude_unset=True)
    if "isbn" in update_data and update_data["isbn"] != book.isbn:
        duplicate = (
            db.query(models.Book)
            .filter(models.Book.isbn == update_data["isbn"])
            .first()
        )
        if duplicate:
            raise HTTPException(status_code=400, detail="ISBN já cadastrado")

    for field, value in update_data.items():
        setattr(book, field, value)

    db.commit()
    db.refresh(book)
    return book


@router.delete(
    "/{book_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def delete_book(book_id: int, db: Session = Depends(get_db)):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livro não encontrado")
    if not book.available:
        raise HTTPException(
            status_code=400, detail="Não é possível excluir um livro emprestado"
        )
    has_history = db.query(models.Loan).filter(models.Loan.book_id == book_id).first()
    if has_history:
        raise HTTPException(
            status_code=400,
            detail="Livro possui histórico de empréstimos e não pode ser excluído",
        )
    db.delete(book)
    db.commit()
