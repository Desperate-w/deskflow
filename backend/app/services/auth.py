import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AuthError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest, TokenResponse, UserResponse


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def login(self, req: LoginRequest) -> TokenResponse:
        stmt = select(User).where(User.email == req.email, User.is_active.is_(True))
        result = await self.db.execute(stmt)
        user = result.scalar_one_or_none()

        if not user or not verify_password(req.password, user.password_hash):
            raise AuthError("邮箱或密码错误")

        token = create_access_token(str(user.id))
        return TokenResponse(
            access_token=token,
            user=UserResponse(
                id=str(user.id),
                email=user.email,
                role=user.role,
                name=user.name,
                created_at=user.created_at,
            ),
        )

    async def get_user_by_id(self, user_id: str) -> User:
        stmt = select(User).where(User.id == uuid.UUID(user_id))
        result = await self.db.execute(stmt)
        user = result.scalar_one_or_none()
        if not user:
            raise AuthError("用户不存在")
        return user

    @staticmethod
    async def create_user(
        db: AsyncSession,
        email: str,
        password: str,
        name: str,
        role: str = "operator",
    ) -> User:
        user = User(
            email=email,
            password_hash=hash_password(password),
            name=name,
            role=role,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return user
