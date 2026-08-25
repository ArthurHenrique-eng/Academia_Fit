from flask import Flask
from flask_cors import CORS

from config import Config
from extensions import db


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)

    CORS(app, supports_credentials=True)

    from routes.auth import auth_bp
    from routes.contato import contato_bp
    from routes.vagas import vagas_bp
    from routes.nutricao import nutricao_bp
    from routes.matriculas import matriculas_bp
    from routes.personal import personal_bp
    from routes.produtos import produtos_bp
    from routes.dashboard import dashboard_bp
    from routes.admin import admin_bp
    from routes.admin_treinos import admin_treinos_bp
    from routes.admin_personal import admin_personal_bp
    from routes.personal_auth import personal_auth_bp

    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(contato_bp, url_prefix="/api")
    app.register_blueprint(vagas_bp, url_prefix="/api")
    app.register_blueprint(nutricao_bp, url_prefix="/api")
    app.register_blueprint(matriculas_bp, url_prefix="/api")
    app.register_blueprint(personal_bp, url_prefix="/api")
    app.register_blueprint(produtos_bp, url_prefix="/api")
    app.register_blueprint(dashboard_bp, url_prefix="/api")
    app.register_blueprint(admin_bp, url_prefix="/api")
    app.register_blueprint(admin_treinos_bp, url_prefix="/api")
    app.register_blueprint(admin_personal_bp, url_prefix="/api")
    app.register_blueprint(personal_auth_bp, url_prefix="/api")

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)