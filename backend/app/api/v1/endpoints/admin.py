from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User, UserRole
from app.schemas.user import AdminUserCreate, AdminUserUpdate, UserResponse
from app.services import user_service

router = APIRouter(prefix="/admin", tags=["Admin"])


def ensure_admin(current_user: User) -> None:
    """Allow access only to active administrators."""

    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required.",
        )


@router.get("/users", response_model=list[UserResponse])
def list_users(
    role: UserRole | None = Query(default=None),  # noqa: B008
    db: Session = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
):
    """List all users, optionally filtered by role."""

    ensure_admin(current_user)

    return user_service.get_users(db=db, role=role)


@router.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_staff_account(
    user_data: AdminUserCreate,
    db: Session = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
):
    """Create an agent or administrator account."""

    ensure_admin(current_user)

    try:
        return user_service.create_staff_user(
            db=db,
            email=str(user_data.email),
            full_name=user_data.full_name,
            password=user_data.password,
            role=UserRole(user_data.role),
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user_account(
    user_id: UUID,
    user_data: AdminUserUpdate,
    db: Session = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
):
    """Update a user's role or active status."""

    ensure_admin(current_user)

    try:
        return user_service.update_user(
            db=db,
            user_id=user_id,
            current_admin_id=current_user.id,
            role=UserRole(user_data.role) if user_data.role else None,
            is_active=user_data.is_active,
        )
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
