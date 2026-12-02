from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    openai_api_key: str
    supervisor_model: str = "gpt-4.1"
    subagent_model: str = "gpt-4.1-mini"

    database_url: str = "postgresql://concierge:concierge@localhost:5433/concierge"
    redis_url: str = "redis://localhost:6380/0"

    embedding_model: str = "all-MiniLM-L6-v2"
    embedding_dim: int = 384

    class Config:
        env_file = ".env"


settings = Settings()
