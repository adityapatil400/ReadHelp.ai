from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database.session import Base, engine
from app.routes import analytics, books, chatbot, dictionary, reader, vocabulary
from app.services.rag_service import is_rag_ready

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="ReadHelp.ai — Local-First AI English Reading & Learning Companion API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    db_mode = "postgresql" if "postgresql" in settings.DATABASE_URL else "sqlite"
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "groq_configured": settings.groq_configured,
        "rag_ready": is_rag_ready(),
        "database_mode": db_mode,
    }


app.include_router(books.router, prefix="/api")
app.include_router(reader.router, prefix="/api")
app.include_router(dictionary.router, prefix="/api")
app.include_router(chatbot.router, prefix="/api")
app.include_router(vocabulary.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
