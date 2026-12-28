from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# --- Auth ---
class LoginRequest(BaseModel):
    email: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1, max_length=72)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Book ---
class BookCreate(BaseModel):
    title: str = Field(..., min_length=1)
    author: str = Field(..., min_length=1)
    isbn: str = Field(..., min_length=10)
    year: Optional[int] = None


class BookUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1)
    author: Optional[str] = Field(None, min_length=1)
    isbn: Optional[str] = Field(None, min_length=10)
    year: Optional[int] = None


class BookResponse(BaseModel):
    id: int
    title: str
    author: str
    isbn: str
    year: Optional[int]
    available: bool

    model_config = ConfigDict(from_attributes=True)


# --- Member ---
class MemberCreate(BaseModel):
    name: str = Field(..., min_length=1)
    email: str
    phone: Optional[str] = None


class MemberUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    email: Optional[str] = None
    phone: Optional[str] = None


class MemberResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str]

    model_config = ConfigDict(from_attributes=True)


# --- Loan ---
class LoanCreate(BaseModel):
    book_id: int
    member_id: int
    days: int = Field(default=7, ge=1, le=60)


class LoanResponse(BaseModel):
    id: int
    book_id: int
    member_id: int
    loan_date: datetime
    due_date: datetime
    return_date: Optional[datetime]
    returned: bool
    is_overdue: bool
    days_overdue: int
    fine_amount: float
    reminder_sent_at: Optional[datetime] = None
    book: Optional[BookResponse] = None
    member: Optional[MemberResponse] = None

    model_config = ConfigDict(from_attributes=True)
