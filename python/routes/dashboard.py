from flask import Blueprint, request, jsonify, session

from extensions import db
from models import (
    Usuario,
    Treino,
    EvolucaoFisica,
    PedidoProduto,
    ContatoPersonal,
    NutricaoMensagem,
)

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


def _classificar_imc(imc: float) -> str:
    if imc < 18.5:
        return "Abaixo do peso"
    if imc < 25:
        return "Peso normal"
    if imc < 30:
        return "Sobrepeso"
    return "Obesidade"


@dashboard_bp.get("/dashboard")
def dashboard():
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


@dashboard_bp.get("/dashboard/imc")
def imc():
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    if not usuario.altura_cm:
        return jsonify(
            {
                "alturaCm": None,
                "atual": None,
                "historico": [],
                "mensagem": "Cadastre sua altura para calcular o IMC.",
            }
        ), 200

    altura_m = float(usuario.altura_cm) / 100
    evolucao = (
        EvolucaoFisica.query.filter_by(usuario_id=usuario.id)
        .order_by(EvolucaoFisica.registrado_em)
        .all()
    )

    historico = []
    for ev in evolucao:
        peso = float(ev.peso_kg)
        valor_imc = round(peso / (altura_m ** 2), 1)
        historico.append(
            {
                "data": ev.registrado_em.isoformat(),
                "pesoKg": peso,
                "imc": valor_imc,
                "classificacao": _classificar_imc(valor_imc),
            }
        )

    atual = historico[-1] if historico else None

    return jsonify(
        {
            "alturaCm": float(usuario.altura_cm),
            "atual": atual,
            "historico": historico,
        }
    ), 200


@dashboard_bp.post("/usuario/altura")
def definir_altura():
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    data = request.get_json(silent=True) or {}
    altura_cm = data.get("alturaCm")

    try:
        altura_cm = float(altura_cm)
        if not (100 <= altura_cm <= 250):
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"erro": "Informe uma altura válida em cm (entre 100 e 250)."}), 400

    usuario.altura_cm = altura_cm
    db.session.commit()

    return jsonify({"mensagem": "Altura salva com sucesso.", "alturaCm": altura_cm}), 200


@dashboard_bp.get("/meus-pedidos")
def meus_pedidos():
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    pedidos = (
        PedidoProduto.query.filter_by(usuario_id=usuario.id)
        .order_by(PedidoProduto.criado_em.desc())
        .all()
    )

    return jsonify(
        [
            {
                "id": p.id,
                "produto": p.produto.nome,
                "emoji": p.produto.emoji,
                "quantidade": p.quantidade,
                "precoUnitario": float(p.preco_unitario),
                "total": float(p.preco_unitario) * p.quantidade,
                "status": p.status,
                "criadoEm": p.criado_em.isoformat() if p.criado_em else None,
            }
            for p in pedidos
        ]
    ), 200


@dashboard_bp.get("/meus-contatos-personal")
def meus_contatos_personal():
    """
    Lista os contatos que o aluno logado já fez com personal
    trainers, incluindo a resposta do personal quando já houver uma
    (campo 'resposta' vem null até o personal responder pelo
    painel dele).
    """
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    contatos = (
        ContatoPersonal.query.filter_by(usuario_id=usuario.id)
        .order_by(ContatoPersonal.criado_em.desc())
        .all()
    )

    return jsonify(
        [
            {
                "id": c.id,
                "personalTrainer": c.personal_trainer.nome,
                "objetivo": c.objetivo,
                "mensagem": c.mensagem,
                "resposta": c.resposta,
                "respondidoEm": c.respondido_em.isoformat() if c.respondido_em else None,
                "criadoEm": c.criado_em.isoformat() if c.criado_em else None,
            }
            for c in contatos
        ]
    ), 200


@dashboard_bp.get("/nutricao/historico")
def historico_nutricao():
    usuario = _usuario_logado()
    if not usuario:
        return jsonify({"erro": "Não autenticado."}), 401

    mensagens = (
        NutricaoMensagem.query.filter_by(usuario_id=usuario.id)
        .order_by(NutricaoMensagem.criado_em)
        .all()
    )

    return jsonify(
        [
            {
                "id": m.id,
                "remetente": m.remetente,
                "mensagem": m.mensagem,
                "criadoEm": m.criado_em.isoformat() if m.criado_em else None,
            }
            for m in mensagens
        ]
    ), 200