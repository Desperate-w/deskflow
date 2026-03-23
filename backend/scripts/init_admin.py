"""Create the default admin user non-interactively."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import async_session_factory, engine
from app.models import Base
from app.services.auth import AuthService

ADMIN_EMAIL = "admin@flowdesk.ai"
ADMIN_NAME = "管理员"
ADMIN_PASSWORD = "admin123"


async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as db:
        from sqlalchemy import select
        from app.models.user import User

        result = await db.execute(select(User).where(User.email == ADMIN_EMAIL))
        if result.scalar_one_or_none():
            print(f"管理员 {ADMIN_EMAIL} 已存在，跳过创建")
        else:
            user = await AuthService.create_user(
                db=db, email=ADMIN_EMAIL, password=ADMIN_PASSWORD,
                name=ADMIN_NAME, role="admin",
            )
            print(f"管理员创建成功: {user.email} / {ADMIN_PASSWORD}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
