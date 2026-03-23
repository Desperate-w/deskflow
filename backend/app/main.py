from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.core.exceptions import AppException

logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("starting_application", env=settings.APP_ENV)

    # Initialize database
    from app.core.database import init_database, close_database
    await init_database()
    logger.info("database_connected")

    # Initialize Redis
    from app.core.redis import init_redis, close_redis
    try:
        await init_redis()
        logger.info("redis_connected")
    except Exception as e:
        logger.warning("redis_connection_failed", error=str(e))

    # Initialize AI components in background to avoid blocking startup
    import threading

    def _init_ai_components():
        from app.ai.retriever import init_chroma
        try:
            init_chroma()
            logger.info("chromadb_connected")
        except Exception as e:
            logger.warning("chromadb_connection_failed", error=str(e))

        from app.ai.embedder import init_embedding_manager
        try:
            init_embedding_manager()
            logger.info("embedding_model_loaded")
        except Exception as e:
            logger.warning("embedding_model_load_failed", error=str(e))

        from app.ai.pipeline import init_pipeline
        try:
            init_pipeline()
            logger.info("rag_pipeline_initialized")
        except Exception as e:
            logger.warning("pipeline_init_failed", error=str(e))

    ai_thread = threading.Thread(target=_init_ai_components, daemon=True)
    ai_thread.start()
    logger.info("ai_components_loading_in_background")

    yield

    # Shutdown
    await close_database()
    from app.core.redis import close_redis
    await close_redis()
    logger.info("application_shutdown")


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global exception handler for AppException
@app.exception_handler(AppException)
async def app_exception_handler(request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}},
    )


# REST API routes
from app.api.v1.router import v1_router  # noqa: E402
app.include_router(v1_router)


# WebSocket endpoints — mounted as a separate sub-app to bypass CORSMiddleware
from fastapi import WebSocket as WS  # noqa: E402
from app.ws.visitor import visitor_ws_endpoint  # noqa: E402
from app.ws.operator import operator_ws_endpoint  # noqa: E402

ws_app = FastAPI()


@ws_app.websocket("/visitor/{agent_id}")
async def ws_visitor(websocket: WS, agent_id: str):
    await visitor_ws_endpoint(websocket, agent_id)


@ws_app.websocket("/operator")
async def ws_operator(websocket: WS):
    await operator_ws_endpoint(websocket)


app.mount("/ws", ws_app)


# Health check
@app.get("/health")
async def health():
    return {"status": "ok", "service": settings.APP_NAME}
