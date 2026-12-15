from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from typing import Optional
from src.database import get_db
from src import models, schemas

router = APIRouter(prefix="/members", tags=["members"])


@router.post("/", response_model=schemas.MemberResponse, status_code=201)
def create_member(member: schemas.MemberCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Member).filter(models.Member.email == member.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="E-mail já cadastrado")
    db_member = models.Member(**member.model_dump())
    db.add(db_member)
    db.commit()
    db.refresh(db_member)
    return db_member


@router.get("/", response_model=list[schemas.MemberResponse])
def list_members(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = Query(None, description="Busca por nome ou e-mail"),
    db: Session = Depends(get_db),
):
    query = db.query(models.Member)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Member.name.ilike(term),
                models.Member.email.ilike(term),
            )
        )
    return query.order_by(models.Member.id.desc()).offset(skip).limit(limit).all()


@router.get("/{member_id}", response_model=schemas.MemberResponse)
def get_member(member_id: int, db: Session = Depends(get_db)):
    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Membro não encontrado")
    return member


@router.put("/{member_id}", response_model=schemas.MemberResponse)
def update_member(
    member_id: int, payload: schemas.MemberUpdate, db: Session = Depends(get_db)
):
    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Membro não encontrado")

    update_data = payload.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != member.email:
        duplicate = (
            db.query(models.Member)
            .filter(models.Member.email == update_data["email"])
            .first()
        )
        if duplicate:
            raise HTTPException(status_code=400, detail="E-mail já cadastrado")

    for field, value in update_data.items():
        setattr(member, field, value)

    db.commit()
    db.refresh(member)
    return member


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_member(member_id: int, db: Session = Depends(get_db)):
    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Membro não encontrado")

    active_loan = (
        db.query(models.Loan)
        .filter(models.Loan.member_id == member_id, models.Loan.returned.is_(False))
        .first()
    )
    if active_loan:
        raise HTTPException(
            status_code=400,
            detail="Não é possível excluir um membro com empréstimos ativos",
        )

    has_history = db.query(models.Loan).filter(models.Loan.member_id == member_id).first()
    if has_history:
        raise HTTPException(
            status_code=400,
            detail="Membro possui histórico de empréstimos e não pode ser excluído",
        )

    db.delete(member)
    db.commit()