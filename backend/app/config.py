import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = BACKEND_ROOT / ".env"

# Load backend/.env reliably regardless of the terminal's current working directory
load_dotenv(dotenv_path=ENV_PATH, override=False)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ReadHelp.ai"
    APP_ENV: str = "development"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    DATABASE_URL: str = f"sqlite:///{BACKEND_ROOT / 'readhelp.db'}"

    UPLOAD_DIR: str = str(BACKEND_ROOT / "storage" / "uploads")
    CHROMA_DIR: str = str(BACKEND_ROOT / "storage" / "chroma")
    MAX_UPLOAD_SIZE_MB: int = 50

    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
    GROQ_TIMEOUT_SECONDS: float = 15.0
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def groq_configured(self) -> bool:
        return bool(self.GROQ_API_KEY and self.GROQ_API_KEY.strip())

    def ensure_dirs(self) -> None:
        upload_path = Path(self.UPLOAD_DIR)
        if not upload_path.is_absolute():
            upload_path = BACKEND_ROOT / upload_path
        chroma_path = Path(self.CHROMA_DIR)
        if not chroma_path.is_absolute():
            chroma_path = BACKEND_ROOT / chroma_path
        upload_path.mkdir(parents=True, exist_ok=True)
        chroma_path.mkdir(parents=True, exist_ok=True)


settings = Settings()
settings.ensure_dirs()
