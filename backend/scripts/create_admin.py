"""Script to create the initial admin user.

Usage:
    cd backend && python -m scripts.create_admin
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import async_session_factory, engine
from app.models import Base
from app.services.auth import AuthService


async def main():
    print("=== FlowDesk AI — 创建管理员账号 ===\n")

    email = input("邮箱: ").strip()
    if not email:
        print("错误: 邮箱不能为空")
        return

    name = input("姓名: ").strip()
    if not name:
        print("错误: 姓名不能为空")
        return

    password = input("密码: ").strip()
    if len(password) < 6:
        print("错误: 密码长度不能少于6位")
        return

    # Create tables if not exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as db:
        try:
            user = await AuthService.create_user(
                db=db,
                email=email,
                password=password,
                name=name,
                role="admin",
            )
            print(f"\n管理员创建成功!")
            print(f"  ID:    {user.id}")
            print(f"  邮箱:  {user.email}")
            print(f"  姓名:  {user.name}")
            print(f"  角色:  {user.role}")
        except Exception as e:
            print(f"\n创建失败: {e}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
