from datetime import datetime

from flask import Blueprint, request, jsonify

from extensions import db
from models import Usuario, Matricula, Unidade, Plano

matriculas_bp = Blueprint("matriculas", __name__)

GENEROS_VALIDOS = {"feminino", "masculino", "outro", "nao-informar"}
PLANOS_VALIDOS = {"premium", "black", "pro"}


def _somente_digitos(valor: str) -> str:
    return "".join(ch for ch in (valor or "") if ch.isdigit())


def _parse_data(valor: str):
    """input type='date' do HTML manda sempre 'YYYY-MM-DD'."""
    try:
        return datetime.strptime(valor, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


@matriculas_bp.post("/matriculas")
def criar_matricula():
    """
    Payload real enviado por matricula.js via
    Object.fromEntries(new FormData(form)):
    { nome, cpf, nascimento, email, telefone, genero, unidade, plano, termos }

    Cria a conta do usuário (sem senha — matricula.html ainda não
    coleta esse campo, ver /api/auth/definir-senha) e o registro de
    matrícula vinculado a ela.
    """
    data = request.get_json(silent=True) or {}

    nome = (data.get("nome") or "").strip()
    cpf = _somente_digitos(data.get("cpf"))
    nascimento = _parse_data((data.get("nascimento") or "").strip())
    email = (data.get("email") or "").strip().lower()
    telefone = (data.get("telefone") or "").strip()
    genero = data.get("genero")
    unidade_slug = (data.get("unidade") or "").strip()
    plano_slug = data.get("plano")
    termos = data.get("termos")

    erros = {}
    if not nome:
        erros["nome"] = "Nome é obrigatório."
    if len(cpf) != 11:
        erros["cpf"] = "CPF inválido."
    if not nascimento:
        erros["nascimento"] = "Data de nascimento inválida ou não informada."
    if not email:
        erros["email"] = "E-mail é obrigatório."
    if len(_somente_digitos(telefone)) < 10:
        erros["telefone"] = "Telefone inválido."
    if genero not in GENEROS_VALIDOS:
        erros["genero"] = "Gênero inválido."
    if plano_slug not in PLANOS_VALIDOS:
        erros["plano"] = "Escolha um plano válido."
    if not termos or termos in ("false", "0", False):
        erros["termos"] = "É necessário aceitar os termos."

    unidade = Unidade.query.filter_by(slug=unidade_slug).first() if unidade_slug else None
    if not unidade:
        erros["unidade"] = "Escolha uma unidade válida."

    if erros:
        return jsonify({"erros": erros}), 400

    if Usuario.query.filter_by(cpf=cpf).first():
        return jsonify({"erros": {"cpf": "Já existe uma matrícula com este CPF."}}), 409
    if Usuario.query.filter_by(email=email).first():
        return jsonify({"erros": {"email": "Já existe uma matrícula com este e-mail."}}), 409

    plano = Plano.query.filter_by(slug=plano_slug).first()

    usuario = Usuario(
        nome=nome,
        cpf=cpf,
        email=email,
        telefone=telefone,
        data_nascimento=nascimento,
        genero=genero,
        unidade_id=unidade.id,
        plano_id=plano.id,
    )
    db.session.add(usuario)
    db.session.flush()  # garante usuario.id antes de criar a matrícula

    matricula = Matricula(usuario_id=usuario.id, unidade_id=unidade.id, plano_id=plano.id)
    db.session.add(matricula)
    db.session.commit()

    return jsonify(
        {
            "mensagem": "Matrícula realizada com sucesso.",
            "usuarioId": usuario.id,
            "matriculaId": matricula.id,
        }
    ), 201