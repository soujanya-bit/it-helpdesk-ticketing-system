
from functools import lru_cache
from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Project root: helpdesk-system/
PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """
    Central configuration for the Helpdesk application.

    Values are loaded from environment variables or the
    project's root .env file.
    """

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application settings
    app_name: str = "IT Helpdesk System"
    environment: str = "development"
    debug: bool = False

    # API settings
    api_v1_prefix: str = "/api/v1"

    # Database settings
    database_url: str = "sqlite:///./helpdesk.db"

    # Authentication settings
    # There is deliberately no default secret.
    # The application requires an environment-provided secret.
    secret_key: str = Field(min_length=32)

    access_token_expire_minutes: int = Field(
        default=30,
        gt=0,
    )

    # Frontend origins allowed to access the backend
    cors_origins: list[str] = [
        "http://localhost:5173",
    ]

    @model_validator(mode="after")
    def validate_security_settings(self):
        """
        Enforce essential production security requirements.
        """
        if not self.database_url.startswith(
            ("sqlite:///", "postgresql+psycopg://")
        ):
            raise ValueError(
                "DATABASE_URL must use SQLite or PostgreSQL with Psycopg."
            )
        if self.secret_key == "dev-only-change-this-secret-key":
            raise ValueError(
                "The default development JWT secret is not allowed."
            )

        if "replace_with" in self.secret_key.lower():
            raise ValueError(
                "Replace the placeholder JWT secret with a generated secret."
            )

        if (
            self.environment.lower() == "production"
            and self.debug
        ):
            raise ValueError(
                "Debug mode must be disabled in production."
            )

        return self


@lru_cache
def get_settings() -> Settings:
    """
    Return a cached Settings instance.

    The configuration is loaded once and reused
    throughout the application.
    """

    return Settings()


# Shared application settings
settings = get_settings()
