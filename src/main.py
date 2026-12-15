from fastapi import FastAPI
from src.database import engine, Base
from src.routers import books, members, loans
from src.config import settings

Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name)

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(books.router)
app.include_router(members.router)
app.include_router(loans.router)


@app.get("/")
def root():
    return {"message": "Biblioteca API está rodando"}
