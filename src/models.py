from datetime import UTC, datetime, timedelta

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from src.database import Base

DAILY_FINE_BRL = 2.0


def _ensure_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="admin", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(UTC), nullable=False)


class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    author = Column(String, nullable=False)
    isbn = Column(String, unique=True, index=True, nullable=False)
    year = Column(Integer, nullable=True)
    available = Column(Boolean, default=True)

    loans = relationship("Loan", back_populates="book")


class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, nullable=True)

    loans = relationship("Loan", back_populates="member")


class Loan(Base):
    __tablename__ = "loans"

    id = Column(Integer, primary_key=True, index=True)
    book_id = Column(Integer, ForeignKey("books.id"), nullable=False)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    loan_date = Column(DateTime, default=lambda: datetime.now(UTC))
    due_date = Column(
        DateTime, default=lambda: datetime.now(UTC) + timedelta(days=7), nullable=False
    )
    return_date = Column(DateTime, nullable=True)
    returned = Column(Boolean, default=False)
    reminder_sent_at = Column(DateTime, nullable=True)

    book = relationship("Book", back_populates="loans")
    member = relationship("Member", back_populates="loans")

    @property
    def is_overdue(self) -> bool:
        if self.returned:
            return False
        due = _ensure_utc(self.due_date)
        return bool(due and datetime.now(UTC) > due)

    @property
    def days_overdue(self) -> int:
        due = _ensure_utc(self.due_date)
        if not due:
            return 0
        reference = (
            _ensure_utc(self.return_date) if self.returned else datetime.now(UTC)
        )
        if not reference or reference <= due:
            return 0
        return max(1, (reference - due).days)

    @property
    def fine_amount(self) -> float:
        return round(self.days_overdue * DAILY_FINE_BRL, 2)
