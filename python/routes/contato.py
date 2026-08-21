from flask import Blueprint, request, jsonify

from extensions import db
from models import Contato, Unidade

contato_bp = Blueprint("contato", __name__)

ASSUNTOS_VALIDOS = {"planos", "matricula", "unidades", "financeiro", "elogio-critica", "outro"}


@contato_bp.post("/contato")
def criar_contato():
    data = request.get_json(silent=True) or {}

    nome = (data.get("nome") or "").strip()
    email = (data.get("email") or "").strip()
    telefone = (data.get("telefone") or "").strip() or None
    unidade_slug = (data.get("unidade") or "").strip() or None
    assunto = data.get("assunto")
    mensagem = (data.get("mensagem") or "").strip()

    erros = {}
    if not nome:
        erros["nome"] = "Nome é obrigatório."
    if not email:
        erros["email"] = "E-mail é obrigatório."
    if assunto not in ASSUNTOS_VALIDOS:
        erros["assunto"] = "Escolha um assunto válido."
    if not mensagem:
        erros["mensagem"] = "Mensagem é obrigatória."

    if erros:
        return jsonify({"erros": erros}), 400

    unidade = None
    if unidade_slug:
        unidade = Unidade.query.filter_by(slug=unidade_slug).first()

    contato = Contato(
        nome=nome,
        email=email,
        telefone=telefone,
        unidade_id=unidade.id if unidade else None,
        assunto=assunto,
        mensagem=mensagem,
    )
    db.session.add(contato)
    db.session.commit()

    return jsonify({"mensagem": "Contato recebido com sucesso."}), 201
