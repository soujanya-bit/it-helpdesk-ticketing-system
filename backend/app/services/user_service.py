
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User, UserRole


def get_users(
    db: Session,
    role: UserRole | None = None,
) -> list[User]:
    """Return all users, optionally filtered by role."""

    query = select(User).order_by(User.created_at.desc())

    if role is not None:
        query = query.where(User.role == role)

    return list(db.scalars(query).all())


def create_staff_user(
    db: Session,
    email: str,
    full_name: str,
    password: str,
    role: UserRole,
) -> User:
    """Create an agent or administrator account."""

    if role not in (UserRole.AGENT, UserRole.ADMIN):
        raise ValueError("Only agent and admin accounts can be created here.")

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise ValueError("A user with this email already exists.")

    user = User(
        email=email,
        full_name=full_name,
        password_hash=hash_password(password),
        role=role,
        is_active=True,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def update_user(
    db: Session,
    user_id: UUID,
    current_admin_id: UUID,
    role: UserRole | None = None,
    is_active: bool | None = None,
) -> User:
    """Update a user's role or account activation status."""

    user = db.get(User, user_id)

    if user is None:
        raise LookupError("User not found.")

    # Prevent an administrator from deactivating their own account.
    if user.id == current_admin_id and is_active is False:
        raise PermissionError("You cannot deactivate your own account.")

    # Protect the system from having no active administrators.
    removes_active_admin = (
        user.role == UserRole.ADMIN
        and user.is_active
        and (
            is_active is False
            or (role is not None and role != UserRole.ADMIN)
        )
    )

    if removes_active_admin:
        active_admin_count = db.scalar(
            select(func.count())
            .select_from(User)
            .where(
                User.role == UserRole.ADMIN,
                User.is_active.is_(True),
            )
        )

        if active_admin_count <= 1:
            raise ValueError(
                "Cannot deactivate or change the role of the last active administrator."
            )

    if role is not None:
        user.role = role

    if is_active is not None:
        user.is_active = is_active

    db.commit()
    db.refresh(user)

    return user
