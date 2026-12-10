import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt
from fastapi.testclient import TestClient

from app.main import app


class AuthenticationApiTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.database_path = os.path.join(
            self.temporary_directory.name, "users.sqlite3"
        )
        self.environment = patch.dict(
            os.environ,
            {
                "AUTH_DATABASE_PATH": self.database_path,
                "JWT_SECRET_KEY": "test-only-signing-secret-for-auth-tests",
            },
        )
        self.environment.start()
        self.client = TestClient(app)

    def tearDown(self):
        self.environment.stop()
        self.temporary_directory.cleanup()

    def create_account(self):
        return self.client.post(
            "/api/auth/signup",
            json={
                "full_name": "Test User",
                "email": "Test.User@example.com",
                "password": "valid-password-123",
            },
        )

    def cleanup_circuit(self, circuit_id):
        from app.services import circuit_service

        circuit = circuit_service._circuits.pop(circuit_id, None)
        if circuit is not None:
            circuit.path.unlink(missing_ok=True)

    def test_signup_duplicate_and_password_hash(self):
        response = self.create_account()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["user"]["email"], "test.user@example.com")
        self.assertNotIn("password", response.json()["user"])

        with closing(sqlite3.connect(self.database_path)) as connection:
            password_hash = connection.execute(
                "SELECT password_hash FROM users"
            ).fetchone()[0]
        self.assertNotEqual(password_hash, "valid-password-123")
        self.assertTrue(password_hash.startswith("$argon2"))

        duplicate = self.client.post(
            "/api/auth/signup",
            json={
                "full_name": "Another User",
                "email": "test.user@example.com",
                "password": "another-password-123",
            },
        )
        self.assertEqual(duplicate.status_code, 409)

    def test_login_and_current_user(self):
        self.create_account()

        login = self.client.post(
            "/api/auth/login",
            json={
                "email": "TEST.USER@example.com",
                "password": "valid-password-123",
            },
        )
        self.assertEqual(login.status_code, 200)
        token = login.json()["access_token"]

        current_user = self.client.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(current_user.status_code, 200)
        self.assertEqual(current_user.json()["full_name"], "Test User")
        self.assertNotIn("password", current_user.json())

        incorrect_password = self.client.post(
            "/api/auth/login",
            json={"email": "test.user@example.com", "password": "incorrect-password"},
        )
        self.assertEqual(incorrect_password.status_code, 401)
        unknown_user = self.client.post(
            "/api/auth/login",
            json={"email": "unknown@example.com", "password": "valid-password-123"},
        )
        self.assertEqual(unknown_user.status_code, 401)
        self.assertEqual(
            self.client.get("/api/auth/me").status_code,
            401,
        )
        self.assertEqual(
            self.client.get(
                "/api/auth/me",
                headers={"Authorization": "Bearer invalid-token"},
            ).status_code,
            401,
        )

        expired_token = jwt.encode(
            {
                "sub": "deleted-user",
                "exp": datetime.now(timezone.utc) - timedelta(seconds=1),
            },
            os.environ["JWT_SECRET_KEY"],
            algorithm="HS256",
        )
        self.assertEqual(
            self.client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {expired_token}"},
            ).status_code,
            401,
        )

    def test_protected_circuit_and_optimization_routes(self):
        requests = [
            ("post", "/api/circuits/upload", {"files": {"file": ("sample.bench", "INPUT(a)")}}),
            ("get", "/api/circuits/unknown-circuit", {}),
            ("post", "/api/circuits/unknown-circuit/process", {}),
            ("get", "/api/circuits/unknown-circuit/floorplan", {}),
            ("post", "/api/optimization/start", {"json": {"circuit_id": "unknown"}}),
            ("get", "/api/optimization/unknown-optimization", {}),
        ]

        for method, url, kwargs in requests:
            with self.subTest(method=method, url=url):
                response = getattr(self.client, method)(url, **kwargs)
                self.assertEqual(response.status_code, 401)

    def test_authenticated_circuit_workflow_keeps_existing_responses(self):
        self.create_account()
        login = self.client.post(
            "/api/auth/login",
            json={
                "email": "test.user@example.com",
                "password": "valid-password-123",
            },
        )
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        upload = self.client.post(
            "/api/circuits/upload",
            headers=headers,
            files={"file": ("sample.bench", "INPUT(a)\nOUTPUT(a)\n")},
        )
        self.assertEqual(upload.status_code, 201)
        circuit_id = upload.json()["circuit_id"]
        self.addCleanup(self.cleanup_circuit, circuit_id)

        info = self.client.get(f"/api/circuits/{circuit_id}", headers=headers)
        self.assertEqual(info.status_code, 200)
        self.assertFalse(info.json()["graph_ready"])

        graph = self.client.post(
            f"/api/circuits/{circuit_id}/process", headers=headers
        )
        self.assertEqual(graph.status_code, 200)
        self.assertEqual(graph.json()["status"], "graph_prepared")

        floorplan = self.client.get(
            f"/api/circuits/{circuit_id}/floorplan", headers=headers
        )
        self.assertEqual(floorplan.status_code, 422)

        optimization = self.client.post(
            "/api/optimization/start",
            headers=headers,
            json={"circuit_id": circuit_id},
        )
        self.assertEqual(optimization.status_code, 501)
        self.assertEqual(optimization.json()["status"], "not_implemented")

        self.client.post(
            "/api/auth/signup",
            json={
                "full_name": "Second User",
                "email": "second@example.com",
                "password": "another-valid-password",
            },
        )
        second_login = self.client.post(
            "/api/auth/login",
            json={
                "email": "second@example.com",
                "password": "another-valid-password",
            },
        )
        other_headers = {
            "Authorization": f"Bearer {second_login.json()['access_token']}"
        }

        hidden_info = self.client.get(
            f"/api/circuits/{circuit_id}", headers=other_headers
        )
        nonexistent_info = self.client.get(
            "/api/circuits/nonexistent-circuit", headers=other_headers
        )
        self.assertEqual(hidden_info.status_code, 404)
        self.assertEqual(hidden_info.json(), nonexistent_info.json())

        for method, url, kwargs in [
            ("post", f"/api/circuits/{circuit_id}/process", {}),
            ("get", f"/api/circuits/{circuit_id}/floorplan", {}),
            (
                "post",
                "/api/optimization/start",
                {"json": {"circuit_id": circuit_id}},
            ),
        ]:
            with self.subTest(method=method, url=url, user="second"):
                response = getattr(self.client, method)(
                    url, headers=other_headers, **kwargs
                )
                self.assertEqual(response.status_code, 404)

    def test_signup_validates_password_length(self):
        password = "secret!"
        response = self.client.post(
            "/api/auth/signup",
            json={
                "full_name": "Test User",
                "email": "test@example.com",
                "password": password,
            },
        )
        self.assertEqual(response.status_code, 422)
        self.assertNotIn(password, response.text)


if __name__ == "__main__":
    unittest.main()
