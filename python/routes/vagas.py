from flask import Blueprint, request, jsonify

from extensions import db
from models import Vaga, Candidatura, Unidade

vagas_bp = Blueprint("vagas", __name__)


@vagas_bp.get("/vagas")
def listar_vagas():
    """
    Hoje as 13 vagas de trabalhe-conosco.html estão hardcoded no HTML.
    Este endpoint existe pra quando o front-end passar a buscá-las
    dinamicamente em vez de tê-las fixas na página.
    """
    vagas = Vaga.query.filter_by(ativa=True).order_by(Vaga.id).all()
    return jsonify(
        [
            {
                "id": v.id,
                "area": v.area,
                "titulo": v.titulo,
                "descricao": v.descricao,
                "localTrabalho": v.local_trabalho,
                "cargaHoraria": v.carga_horaria,
                "requisito": v.requisito,
            }
            for v in vagas
        ]
    ), 200


@vagas_bp.post("/vagas/candidaturas")
def criar_candidatura():
    """
    Payload real enviado pelo trabalhe-conosco.js via
    Object.fromEntries(new FormData(form)):
    { vagaNome, nome, email, telefone, unidadeInteresse, curriculoLink, mensagem }
    """
    data = request.get_json(silent=True) or {}

    vaga_titulo = (data.get("vagaNome") or "").strip()
    nome = (data.get("nome") or "").strip()
    email = (data.get("email") or "").strip()
    telefone = (data.get("telefone") or "").strip()
    unidade_slug = (data.get("unidadeInteresse") or "").strip() or None
    curriculo_link = (data.get("curriculoLink") or "").strip() or None
    mensagem = (data.get("mensagem") or "").strip()

    erros = {}
    vaga = Vaga.query.filter_by(titulo=vaga_titulo, ativa=True).first() if vaga_titulo else None
    if not vaga:
        erros["vaga"] = "Vaga não encontrada ou não está mais ativa."
    if not nome:
        erros["nome"] = "Nome é obrigatório."
    if not email:
        erros["email"] = "E-mail é obrigatório."
    if not telefone:
        erros["telefone"] = "Telefone é obrigatório."
    if not mensagem:
        erros["mensagem"] = "Mensagem é obrigatória."

    if erros:
        return jsonify({"erros": erros}), 400

    # 'sede' e 'qualquer' não existem na tabela unidades (não são
    # unidades físicas), então a busca abaixo naturalmente resulta em
    # unidade=None nesses dois casos — o que é o comportamento certo.
    unidade = None
    if unidade_slug:
        unidade = Unidade.query.filter_by(slug=unidade_slug).first()

    candidatura = Candidatura(
        vaga_id=vaga.id,
        unidade_interesse_id=unidade.id if unidade else None,
        nome=nome,
        email=email,
        telefone=telefone,
        curriculo_link=curriculo_link,
        mensagem=mensagem,
    )
    db.session.add(candidatura)
    db.session.commit()

    return jsonify({"mensagem": "Candidatura enviada com sucesso."}), 201
