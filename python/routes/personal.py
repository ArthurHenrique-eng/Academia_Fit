from flask import Blueprint, request, jsonify, session

from extensions import db
from models import ContatoPersonal, PersonalTrainer

personal_bp = Blueprint("personal", __name__)

OBJETIVOS_VALIDOS = {"musculacao", "perda_peso", "resistencia", "flexibilidade", "rehab", "outros"}


@personal_bp.get("/personal-trainers")
def listar_personal_trainers():
    """
    Hoje os 6 personal trainers de personal.html estão hardcoded no
    HTML. Este endpoint existe pra quando o front-end passar a
    buscá-los dinamicamente.
    """
    trainers = PersonalTrainer.query.filter_by(ativo=True).order_by(PersonalTrainer.id).all()
    return jsonify(
        [
            {
                "id": t.id,
                "nome": t.nome,
                "anosExperiencia": t.anos_experiencia,
                "foco": t.foco,
                "avaliacaoMedia": float(t.avaliacao_media),
                "totalAvaliacoes": t.total_avaliacoes,
            }
            for t in trainers
        ]
    ), 200


@personal_bp.post("/contato-personal")
def criar_contato_personal():
    """
    Payload real que personal.js vai enviar quando o fetch for
    ativado (hoje está comentado). O form usa os mesmos nomes de
    campo do HTML: personalName, name, email, phone, objective, message.
    """
    data = request.get_json(silent=True) or {}

    personal_nome = (data.get("personalName") or "").strip()
    nome = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    telefone = (data.get("phone") or "").strip()
    objetivo = data.get("objective")
    mensagem = (data.get("message") or "").strip()

    erros = {}
    trainer = PersonalTrainer.query.filter_by(nome=personal_nome, ativo=True).first() if personal_nome else None
    if not trainer:
        erros["personalName"] = "Personal trainer não encontrado."
    if not nome:
        erros["name"] = "Nome é obrigatório."
    if not email:
        erros["email"] = "E-mail é obrigatório."
    if not telefone:
        erros["phone"] = "Telefone é obrigatório."
    if objetivo not in OBJETIVOS_VALIDOS:
        erros["objective"] = "Escolha um objetivo válido."
    if not mensagem:
        erros["message"] = "Mensagem é obrigatória."

    if erros:
        return jsonify({"erros": erros}), 400

    contato = ContatoPersonal(
        personal_trainer_id=trainer.id,
        usuario_id=session.get("usuario_id"),  # None se o visitante não estiver logado
        nome=nome,
        email=email,
        telefone=telefone,
        objetivo=objetivo,
        mensagem=mensagem,
    )
    db.session.add(contato)
    db.session.commit()

    return jsonify({"mensagem": "Mensagem enviada com sucesso."}), 201