from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    DATABASE_URL: str
    SUPABASE_URL: str
    SUPABASE_KEY: str
    CORS_ORIGINS: list[str] = [
        "https://matheuspadilha97.github.io"]


settings = Settings()
