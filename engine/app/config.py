import os
from pathlib import Path

DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://palier:palier@db:5432/palier")
DATA_DIR = Path(os.environ.get("DATA_DIR", "/data"))
MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "40"))
MAX_PAGES = int(os.environ.get("MAX_PAGES", "400"))
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
PUBLIC_URL = os.environ.get("PUBLIC_URL", "http://localhost:3000").rstrip("/")
SEED_DEMO = os.environ.get("SEED_DEMO", "true").lower() == "true"
DEMO_PASSWORD = os.environ.get("DEMO_PASSWORD", "atelier-demo")
# Optional language model, any OpenAI-compatible endpoint (Mistral, Ollama, vLLM...).
LLM_BASE_URL = os.environ.get("LLM_BASE_URL", "").rstrip("/")
LLM_MODEL = os.environ.get("LLM_MODEL", "")
LLM_API_KEY = os.environ.get("LLM_API_KEY", "")
MCP_TOKEN = os.environ.get("MCP_TOKEN", "")
