
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class UserBase(BaseModel):
    """Common fields shared by user schemas."""

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)


class UserCreate(UserBase):
    """Fields required when registering a new employee."""

    password: str = Field(min_length=8, max_length=128)


class AdminUserCreate(UserBase):
    """Fields an administrator can use to create staff accounts."""

    password: str = Field(min_length=8, max_length=128)
    role: str = Field(pattern=r"^(agent|admin)$")


class AdminUserUpdate(BaseModel):
    """Fields an administrator can update on an existing account."""

    role: str | None = Field(
        default=None,
        pattern=r"^(employee|agent|admin)$",
    )
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_update(self):
        if self.role is None and self.is_active is None:
            raise ValueError("At least one field must be provided.")

        return self


class UserLogin(BaseModel):
    """Credentials required for user login."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(UserBase):
    """User information returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: str
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    """JWT access token returned after successful login."""

    access_token: str
    token_type: str = "bearer"
