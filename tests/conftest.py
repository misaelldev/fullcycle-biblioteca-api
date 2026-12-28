import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from src.database import Base, get_db
from src.main import app
from src.models import User
from src.security import create_access_token, hash_password

# Banco de teste em SQLite (arquivo local rápido, isolado do Postgres)
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

TEST_ADMIN_EMAIL = "admin@test.local"
TEST_ADMIN_HASH = hash_password("testpassword123")


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def anon_client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def client(db_session):
    admin = db_session.query(User).filter(User.email == TEST_ADMIN_EMAIL).first()
    if admin is None:
        admin = User(
            name="Admin Teste",
            email=TEST_ADMIN_EMAIL,
            hashed_password=TEST_ADMIN_HASH,
            role="admin",
            is_active=True,
        )
        db_session.add(admin)
        db_session.commit()
        db_session.refresh(admin)

    token = create_access_token(user_id=admin.id, role=admin.role)
    with TestClient(app) as c:
        c.headers["Authorization"] = f"Bearer {token}"
        yield c
