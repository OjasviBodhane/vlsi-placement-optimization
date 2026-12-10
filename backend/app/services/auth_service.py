import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator

import jwt
from pwdlib import PasswordHash


PASSWORD_HASHER = PasswordHash.recommended()
JWT_ALGORITHM = "HS256"


class DuplicateEmailError(Exception):
    """An account already exists for the normalized email address."""


class InvalidCredentialsError(Exception):
    """The supplied email or password is incorrect."""


class AuthConfigurationError(Exception):
    """Authentication configuration is incomplete."""


def _database_path() -> Path:
    configured_path = os.getenv("AUTH_DATABASE_PATH")
    if configured_path:
        return Path(configured_path)
    return Path(__file__).resolve().parents[2] / "data" / "users.sqlite3"


def _connect() -> sqlite3.Connection:
    database_path = _database_path()
    database_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(database_path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    return connection


@contextmanager
def _database_connection() -> Iterator[sqlite3.Connection]:
    connection = _connect()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def _public_user(row: sqlite3.Row) -> dict[str, str]:
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "email": row["email"],
    }


def create_user(full_name: str, email: str, password: str) -> dict[str, str]:
    normalized_email = email.strip().lower()
    password_hash = PASSWORD_HASHER.hash(password)
    user_id = str(uuid.uuid4())

    try:
        with _database_connection() as connection:
            connection.execute(
                """
                INSERT INTO users (id, full_name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    full_name.strip(),
                    normalized_email,
                    password_hash,
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            row = connection.execute(
                "SELECT id, full_name, email FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
    except sqlite3.IntegrityError as exc:
        raise DuplicateEmailError from exc

    if row is None:
        raise RuntimeError("The newly created user could not be retrieved.")
    return _public_user(row)


def authenticate_user(email: str, password: str) -> dict[str, str]:
    normalized_email = email.strip().lower()
    with _database_connection() as connection:
        row = connection.execute(
            "SELECT id, full_name, email, password_hash FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()

    if row is None or not PASSWORD_HASHER.verify(password, row["password_hash"]):
        raise InvalidCredentialsError
    return _public_user(row)


def get_user_by_id(user_id: str) -> dict[str, str] | None:
    with _database_connection() as connection:
        row = connection.execute(
            "SELECT id, full_name, email FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    return _public_user(row) if row is not None else None


def create_access_token(user_id: str) -> str:
    secret = os.getenv("JWT_SECRET_KEY")
    if not secret:
        raise AuthConfigurationError("JWT_SECRET_KEY must be configured.")
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=int(os.getenv("JWT_ACCESS_TOKEN_MINUTES", "30"))
    )
    return jwt.encode(
        {"sub": user_id, "exp": expires_at},
        secret,
        algorithm=JWT_ALGORITHM,
    )


def decode_access_token(token: str) -> str:
    secret = os.getenv("JWT_SECRET_KEY")
    if not secret:
        raise AuthConfigurationError("JWT_SECRET_KEY must be configured.")
    payload = jwt.decode(token, secret, algorithms=[JWT_ALGORITHM])
    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject:
        raise jwt.InvalidTokenError("Token subject is missing.")
    return subject
