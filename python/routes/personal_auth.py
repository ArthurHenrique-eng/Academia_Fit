from datetime import datetime

from flask import Blueprint, request, jsonify, session
from werkzeug.security import check_password_hash

from extensions import db
from models import PersonalTrainer, ContatoPersonal

personal_auth_bp = Blueprint("personal_auth", __name__)


def _personal_logado():
    personal_id = session.get("personal_id")
    if not personal_id:
        return None
    trainer = PersonalTrainer.query.get(personal_id)
    if not trainer or not trainer.ativo:
        session.pop("personal_id", None)
        return None
    return trainer


def _requer_personal():
    if not _personal_logado():
        return jsonify({"erro": "Acesso restrito ao personal trainer."}), 401
    return None


@personal_auth_bp.post("/personal/login")
def personal_login():
    """
    Login do personal trainer. Sessão própria (personal_id),
    separada de usuario_id (aluno) e admin_id (administrador) — um
    personal logado não é tratado como aluno nem como admin em
    nenhum outro endpoint.
    """
    data = request.get_json(silent=True) or {}
    login = (data.get("login") or "").strip()
    senha = data.get("senha") or ""

    if not login or not senha:
        return jsonify({"erro": "Login e senha são obrigatórios."}), 400

    trainer = PersonalTrainer.query.filter_by(login=login, ativo=True).first()
    if not trainer or not trainer.senha_hash or not check_password_hash(trainer.senha_hash, senha):
        return jsonify({"erro": "Login ou senha inválidos."}), 401

    session["personal_id"] = trainer.id

    return jsonify({"mensagem": "Login realizado.", "nome": trainer.nome}), 200


@personal_auth_bp.post("/personal/logout")
def personal_logout():
    session.pop("personal_id", None)
    return jsonify({"mensagem": "Logout realizado."}), 200


@personal_auth_bp.get("/personal/painel")
def painel():
    """Dados do próprio personal logado + suas mensagens recebidas."""
    erro = _requer_personal()
    if erro:
        return erro

    trainer = _personal_logado()
    contatos = (
        ContatoPersonal.query.filter_by(personal_trainer_id=trainer.id)
        .order_by(ContatoPersonal.criado_em.desc())
        .all()
    )

    return jsonify(
        {
            "conta": {
                "id": trainer.id,
                "nome": trainer.nome,
                "email": trainer.email,
                "foco": trainer.foco,
                "anosExperiencia": trainer.anos_experiencia,
            },
            "mensagens": [
                {
                    "id": c.id,
                    "nome": c.nome,
                    "email": c.email,
                    "telefone": c.telefone,
                    "objetivo": c.objetivo,
                    "mensagem": c.mensagem,
                    "resposta": c.resposta,
                    "respondidoEm": c.respondido_em.isoformat() if c.respondido_em else None,
                    "criadoEm": c.criado_em.isoformat() if c.criado_em else None,
                }
                for c in contatos
            ],
        }
    ), 200


@personal_auth_bp.post("/personal/mensagens/<int:contato_id>/responder")
def responder_mensagem(contato_id):
    """
    O personal responde a mensagem de um aluno. A resposta fica
    salva em contatos_personal.resposta e passa a aparecer no
    dashboard do aluno que enviou o contato.
    """
    erro = _requer_personal()
    if erro:
        return erro

    trainer = _personal_logado()
    contato = ContatoPersonal.query.get(contato_id)

    if not contato or contato.personal_trainer_id != trainer.id:
        return jsonify({"erro": "Mensagem não encontrada."}), 404

    data = request.get_json(silent=True) or {}
    resposta = (data.get("resposta") or "").strip()

    if not resposta:
        return jsonify({"erro": "A resposta não pode ficar em branco."}), 400

    contato.resposta = resposta
    contato.respondido_em = datetime.utcnow()
    db.session.commit()

    return jsonify({"mensagem": "Resposta enviada com sucesso."}), 200