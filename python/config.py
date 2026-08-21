import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """
    Configuração central da aplicação.

    A porta do MySQL muda entre ambientes (3307 no curso, 3306 em
    casa), então ela nunca é fixada aqui — sempre vem do .env via
    DB_PORT. Se DB_PORT não existir no .env, cai no padrão 3306.
    """

    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = int(os.getenv("DB_PORT", 3306))
    DB_USER = os.getenv("DB_USER", "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_NAME = os.getenv("DB_NAME", "academiafit")

    SQLALCHEMY_DATABASE_URI = (
        f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}"
        f"@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    SECRET_KEY = os.getenv("SECRET_KEY", "dev")
