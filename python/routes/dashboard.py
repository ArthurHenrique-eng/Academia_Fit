from flask import Blueprint, request, jsonify, session

from extensions import db
from models import Usuario, Treino, EvolucaoFisica

dashboard_bp = Blueprint("dashboard", __name__)


def _usuario_logado():
    usuario_id = session.get("usuario_id")
    if not usuario_id:
        return None
    usuario = Usuario.query.get(usuario_id)
    if not usuario:
        session.clear()
        return None
    return usuario


@dashboard_bp.get("/dashboard")
def dashboard():
    """
    Visão agregada do aluno logado: dados da conta, treinos ativos
    (com exercícios) e histórico de evolução física.
    """
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    treinos = Treino.query.filter_by(usuario_id=usuario.id, ativo=True).order_by(Treino.id).all()
    evolucao = (
        EvolucaoFisica.query.filter_by(usuario_id=usuario.id)
        .order_by(EvolucaoFisica.registrado_em)
        .all()
    )

    return jsonify(
        {
            "conta": {
                "nome": usuario.nome,
                "email": usuario.email,
                "plano": usuario.plano.slug if usuario.plano else None,
                "unidade": usuario.unidade.nome if usuario.unidade else None,
            },
            "treinos": [
                {
                    "id": t.id,
                    "nome": t.nome,
                    "objetivo": t.objetivo,
                    "exercicios": [
                        {
                            "nome": e.nome,
                            "series": e.series,
                            "repeticoes": e.repeticoes,
                            "cargaKg": float(e.carga_kg) if e.carga_kg is not None else None,
                        }
                        for e in t.exercicios
                    ],
                }
                for t in treinos
            ],
            "evolucaoFisica": [
                {
                    "data": ev.registrado_em.isoformat(),
                    "pesoKg": float(ev.peso_kg),
                    "percentualGordura": float(ev.percentual_gordura) if ev.percentual_gordura is not None else None,
                    "medidaCinturaCm": float(ev.medida_cintura_cm) if ev.medida_cintura_cm is not None else None,
                }
                for ev in evolucao
            ],
        }
    ), 200


@dashboard_bp.post("/evolucao-fisica")
def registrar_evolucao():
    """Registra um novo ponto de evolução física para o aluno logado."""
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    data = request.get_json(silent=True) or {}
    peso_kg = data.get("pesoKg")
    percentual_gordura = data.get("percentualGordura")
    medida_cintura_cm = data.get("medidaCinturaCm")

    erros = {}
    try:
        peso_kg = float(peso_kg)
        if peso_kg <= 0:
            raise ValueError
    except (TypeError, ValueError):
        erros["pesoKg"] = "Peso é obrigatório e precisa ser um número maior que zero."

    if erros:
        return jsonify({"erros": erros}), 400

    registro = EvolucaoFisica(
        usuario_id=usuario.id,
        peso_kg=peso_kg,
        percentual_gordura=percentual_gordura,
        medida_cintura_cm=medida_cintura_cm,
    )
    db.session.add(registro)
    db.session.commit()

    return jsonify({"mensagem": "Registro de evolução salvo com sucesso."}), 201