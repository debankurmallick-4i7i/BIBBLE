import os
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

os.environ["SUPABASE_URL"] = "https://example.supabase.co"
os.environ["SUPABASE_KEY"] = "test-only-key"
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "test-only-key"
os.environ["GEMINI_API_KEY"] = "test-only-key"
os.environ["OPENROUTER_API_KEY"] = "test-only-key"

from fastapi import HTTPException

from app import main


class AuthRefreshTests(unittest.TestCase):
    def test_returns_both_rotated_session_tokens(self):
        expected = SimpleNamespace(
            session=SimpleNamespace(
                access_token="new-access",
                refresh_token="new-refresh",
            ),
            user=SimpleNamespace(
                id="user-id",
                user_metadata={"full_name": "Test creator"},
                email="creator@example.test",
            ),
        )
        auth = SimpleNamespace(
            refresh_session=lambda token: expected
        )

        with patch.object(main, "supabase", SimpleNamespace(auth=auth)):
            response = main.refresh_auth_session(
                main.RefreshSessionRequest(refresh_token="old-refresh")
            )

        self.assertEqual(response["access_token"], "new-access")
        self.assertEqual(response["refresh_token"], "new-refresh")
        self.assertEqual(response["user_id"], "user-id")

    def test_invalid_refresh_token_returns_unauthorized(self):
        class InvalidRefresh(Exception):
            status = 400

        def fail_refresh(_token):
            raise InvalidRefresh()

        with patch.object(
            main,
            "supabase",
            SimpleNamespace(auth=SimpleNamespace(refresh_session=fail_refresh)),
        ):
            with self.assertRaises(HTTPException) as error:
                main.refresh_auth_session(
                    main.RefreshSessionRequest(refresh_token="invalid")
                )

        self.assertEqual(error.exception.status_code, 401)

    def test_password_reset_request_uses_configured_frontend_origin(self):
        reset_password = Mock()
        auth = SimpleNamespace(reset_password_for_email=reset_password)

        with (
            patch.object(main, "FRONTEND_ORIGIN", "https://app.example.test"),
            patch.object(main, "supabase", SimpleNamespace(auth=auth)),
        ):
            response = main.request_password_reset(
                main.PasswordResetRequest(email="creator@example.com")
            )

        self.assertEqual(response["status"], "success")
        reset_password.assert_called_once_with(
            "creator@example.com",
            options={
                "redirect_to": (
                    "https://app.example.test/?password-reset=1"
                )
            },
        )

    def test_password_reset_completion_uses_recovery_session(self):
        auth = SimpleNamespace(
            set_session=Mock(),
            update_user=Mock(return_value=SimpleNamespace(user=object())),
        )
        client = SimpleNamespace(auth=auth)

        with patch.object(main, "create_client", return_value=client):
            response = main.complete_password_reset(
                main.PasswordResetCompleteRequest(
                    access_token="recovery-access",
                    refresh_token="recovery-refresh",
                    password="new-password-123",
                )
            )

        self.assertEqual(response["status"], "success")
        auth.set_session.assert_called_once_with(
            "recovery-access",
            "recovery-refresh",
        )
        auth.update_user.assert_called_once_with(
            {"password": "new-password-123"}
        )


if __name__ == "__main__":
    unittest.main()
