from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash

from extensions import db
from models import Usuario

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/auth/definir-senha")
def definir_senha():
    """
    Permite que um usuário criado via matrícula (sem senha ainda)
    defina a senha pela primeira vez. Necessário porque
    matricula.html hoje não coleta senha no formulário.
    """
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    senha = data.get("senha") or ""

    if not email or not senha:
        return jsonify({"erro": "E-mail e senha são obrigatórios."}), 400
    if len(senha) < 6:
        return jsonify({"erro": "A senha precisa ter pelo menos 6 caracteres."}), 400

    usuario = Usuario.query.filter_by(email=email).first()
    if not usuario:
        return jsonify({"erro": "Usuário não encontrado."}), 404
    if usuario.senha_hash:
        return jsonify({"erro": "Este usuário já tem senha definida. Use o login."}), 409

    usuario.senha_hash = generate_password_hash(senha)
    db.session.commit()

    return jsonify({"mensagem": "Senha definida com sucesso. Você já pode fazer login."}), 200


@auth_bp.post("/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    senha = data.get("senha") or ""

    if not email or not senha:
        return jsonify({"erro": "E-mail e senha são obrigatórios."}), 400

    usuario = Usuario.query.filter_by(email=email).first()
    if not usuario or not usuario.senha_hash or not check_password_hash(usuario.senha_hash, senha):
        return jsonify({"erro": "E-mail ou senha inválidos."}), 401

    session["usuario_id"] = usuario.id

    return jsonify({"mensagem": "Login realizado.", "nome": usuario.nome}), 200


@auth_bp.post("/auth/logout")
def logout():
    session.clear()
    return jsonify({"mensagem": "Logout realizado."}), 200


@auth_bp.get("/usuario/plano")
def usuario_plano():
    """
    Endpoint já chamado de verdade pelo nutricao.js — o front-end
    compara data.plano === 'pro' pra liberar o chat de nutrição.
    """
    usuario_id = session.get("usuario_id")
    if not usuario_id:
        return jsonify({"erro": "Não autenticado."}), 401

    usuario = Usuario.query.get(usuario_id)
    if not usuario:
        session.clear()
        return jsonify({"erro": "Não autenticado."}), 401

    plano_slug = usuario.plano.slug if usuario.plano else None
    return jsonify({"plano": plano_slug}), 200
