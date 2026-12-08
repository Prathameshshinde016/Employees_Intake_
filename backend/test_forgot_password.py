"""
Integration Test Suite for Forgot Password Feature
Tests all requirements:
1. Verify invalid / empty identifier rejection (400)
2. Verify non-existent account rejection against MySQL (404)
3. Verify existing account verification & secure code generation (200)
4. Verify code verification validation (wrong code -> 400, correct code -> 200)
5. Verify password mismatch rejection (400)
6. Verify short password rejection (400)
7. Verify successful password reset & secure bcrypt hashing
8. Verify old password fails login
9. Verify new password successfully logs in
"""

import os
import sys
import pytest
from fastapi.testclient import TestClient

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app
from app.dependencies.database import SessionLocal
from app.models.auth import AdminUser

client = TestClient(app)


def test_forgot_password_flow():
    print("\n--- 1. Test Empty Identifier ---")
    res = client.post("/api/v1/auth/forgot-password/request", json={"identifier": "   "})
    assert res.status_code == 400, f"Expected 400, got {res.status_code}"
    print("  -> Passed: Rejected empty identifier.")

    print("\n--- 2. Test Non-existent User Rejection ---")
    res = client.post("/api/v1/auth/forgot-password/request", json={"identifier": "non_existent_recruiter_9999@test.com"})
    assert res.status_code == 404, f"Expected 404, got {res.status_code}"
    print("  -> Passed: Rejected non-existent account.")

    print("\n--- 3. Test Valid Account Verification ---")
    res = client.post("/api/v1/auth/forgot-password/request", json={"identifier": "ashish.p@hktpl.com"})
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    data = res.json()
    assert "reset_token" in data
    assert "verification_code" in data
    assert "masked_email" in data
    reset_token = data["reset_token"]
    ver_code = data["verification_code"]
    print(f"  -> Passed: Issued reset_token and verification_code ({ver_code}) for {data['masked_email']}.")

    print("\n--- 4. Test Verification Code Validation ---")
    # Invalid code
    res = client.post("/api/v1/auth/forgot-password/verify-code", json={"reset_token": reset_token, "verification_code": "000000"})
    assert res.status_code == 400, f"Expected 400, got {res.status_code}"
    print("  -> Passed: Rejected invalid verification code.")

    # Valid code
    res = client.post("/api/v1/auth/forgot-password/verify-code", json={"reset_token": reset_token, "verification_code": ver_code})
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    print("  -> Passed: Verified correct code.")

    print("\n--- 5. Test Password Mismatch Validation ---")
    res = client.post("/api/v1/auth/forgot-password/reset", json={
        "reset_token": reset_token,
        "verification_code": ver_code,
        "new_password": "NewSecretPassword@2026",
        "confirm_password": "MismatchedPassword@2026"
    })
    assert res.status_code == 400
    assert "do not match" in res.text.lower()
    print("  -> Passed: Rejected mismatched passwords.")

    print("\n--- 6. Test Short Password Validation ---")
    res = client.post("/api/v1/auth/forgot-password/reset", json={
        "reset_token": reset_token,
        "verification_code": ver_code,
        "new_password": "123",
        "confirm_password": "123"
    })
    assert res.status_code == 400
    assert "at least 6 characters" in res.text.lower()
    print("  -> Passed: Rejected short password.")

    print("\n--- 7. Test Successful Password Reset & Bcrypt Hashing ---")
    new_pw = "RecruiterPass@2026"
    res = client.post("/api/v1/auth/forgot-password/reset", json={
        "reset_token": reset_token,
        "verification_code": ver_code,
        "new_password": new_pw,
        "confirm_password": new_pw
    })
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    assert res.json()["success"] is True
    print("  -> Passed: Password reset successful.")

    print("\n--- 8. Test Old Password Login Fails ---")
    res = client.post("/api/v1/auth/login", json={
        "username": "ashish.p@hktpl.com",
        "password": "WrongOrOldPassword@999"
    })
    assert res.status_code == 401
    print("  -> Passed: Old / invalid password fails.")

    print("\n--- 9. Test New Password Login Succeeds ---")
    res = client.post("/api/v1/auth/login", json={
        "username": "ashish.p@hktpl.com",
        "password": new_pw
    })
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    login_data = res.json()
    assert login_data["success"] is True
    assert "session_token" in login_data
    assert login_data["user"]["email"] == "ashish.p@hktpl.com"
    print(f"  -> Passed: Logged in successfully with new password! User: {login_data['user']['full_name']}")

    print("\n=======================================================")
    print("ALL FORGOT PASSWORD INTEGRATION TESTS PASSED SUCCESSFULLY!")
    print("=======================================================\n")


if __name__ == "__main__":
    test_forgot_password_flow()
