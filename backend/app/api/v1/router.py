from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.agents import router as agents_router
from app.api.v1.knowledge import router as knowledge_router
from app.api.v1.conversations import router as conversations_router
from app.api.v1.widget import router as widget_router

v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(auth_router)
v1_router.include_router(agents_router)
v1_router.include_router(knowledge_router)
v1_router.include_router(conversations_router)
v1_router.include_router(widget_router)
