from typing import Optional, List
from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    username: str  # Can be username or email
    password: str


class AdminUserProfile(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    avatar: str

    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    success: bool = True
    session_token: str
    token_type: str = "bearer"
    user: AdminUserProfile


class ForgotPasswordRequest(BaseModel):
    identifier: str  # Registered username or corporate email


class ForgotPasswordResponse(BaseModel):
    success: bool = True
    message: str
    reset_token: str
    masked_email: str
    verification_code: Optional[str] = None


class VerifyResetCodeRequest(BaseModel):
    reset_token: str
    verification_code: str


class ResetPasswordRequest(BaseModel):
    reset_token: str
    verification_code: str
    new_password: str
    confirm_password: str


class ResetPasswordResponse(BaseModel):
    success: bool = True
    message: str
