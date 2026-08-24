from flask import Blueprint, request, jsonify, session

from extensions import db
from models import Administrador, Usuario, Treino, Exercicio

admin_treinos_bp = Blueprint("admin_treinos", __name__)


def _requer_admin():
    admin_id = session.get("admin_id")
    if not admin_id or not Administrador.query.get(admin_id):
        return jsonify({"erro": "Acesso restrito ao administrador."}), 401
    return None


def _serializar_treino(t: Treino) -> dict:
    return {
        "id": t.id,
        "usuarioId": t.usuario_id,
        "nome": t.nome,
        "objetivo": t.objetivo,
        "ativo": t.ativo,
        "criadoEm": t.criado_em.isoformat() if t.criado_em else None,
        "exercicios": [
            {
                "id": e.id,
                "nome": e.nome,
                "series": e.series,
                "repeticoes": e.repeticoes,
                "cargaKg": float(e.carga_kg) if e.carga_kg is not None else None,
                "ordem": e.ordem,
            }
            for e in t.exercicios
        ],
    }


def _validar_exercicios(exercicios_payload):
    """
    Valida a lista de exercícios recebida no corpo da requisição.
    Retorna (lista_validada, erro) — erro é None se tudo estiver ok.
    """
    if not isinstance(exercicios_payload, list):
        return None, "Exercícios devem ser enviados como uma lista."

    validados = []
    for i, ex in enumerate(exercicios_payload):
        nome = (ex.get("nome") or "").strip()
        series = ex.get("series")
        repeticoes = (ex.get("repeticoes") or "").strip()
        carga_kg = ex.get("cargaKg")

        if not nome:
            return None, f"Exercício {i + 1}: nome é obrigatório."
        try:
            series = int(series)
            if series <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return None, f"Exercício {i + 1}: número de séries inválido."
        if not repeticoes:
            return None, f"Exercício {i + 1}: repetições são obrigatórias."

        if carga_kg is not None and carga_kg != "":
            try:
                carga_kg = float(carga_kg)
            except (TypeError, ValueError):
                return None, f"Exercício {i + 1}: carga inválida."
        else:
            carga_kg = None

        validados.append(
            {
                "nome": nome,
                "series": series,
                "repeticoes": repeticoes,
                "carga_kg": carga_kg,
                "ordem": i,
            }
        )

    return validados, None


@admin_treinos_bp.get("/admin/alunos/<int:usuario_id>/treinos")
def listar_treinos_do_aluno(usuario_id):
    """Lista todos os treinos (ativos e inativos) de um aluno específico."""
    erro = _requer_admin()
    if erro:
        return erro

    if not Usuario.query.get(usuario_id):
        return jsonify({"erro": "Aluno não encontrado."}), 404

    treinos = Treino.query.filter_by(usuario_id=usuario_id).order_by(Treino.criado_em.desc()).all()
    return jsonify([_serializar_treino(t) for t in treinos]), 200


@admin_treinos_bp.post("/admin/treinos")
def criar_treino():
    """
    Cria um treino com sua lista de exercícios pra um aluno.
    Payload esperado:
    {
      "usuarioId": 1,
      "nome": "Treino A - Peito e Tríceps",
      "objetivo": "Hipertrofia",
      "exercicios": [
        { "nome": "Supino reto", "series": 4, "repeticoes": "8-12", "cargaKg": 60 },
        ...
      ]
    }
    """
    erro = _requer_admin()
    if erro:
        return erro

    data = request.get_json(silent=True) or {}
    usuario_id = data.get("usuarioId")
    nome = (data.get("nome") or "").strip()
    objetivo = (data.get("objetivo") or "").strip() or None
    exercicios_payload = data.get("exercicios") or []

    erros = {}
    usuario = Usuario.query.get(usuario_id) if usuario_id else None
    if not usuario:
        erros["usuarioId"] = "Aluno não encontrado."
    if not nome:
        erros["nome"] = "Nome do treino é obrigatório."

    exercicios_validados, erro_exercicios = _validar_exercicios(exercicios_payload)
    if erro_exercicios:
        erros["exercicios"] = erro_exercicios

    if erros:
        return jsonify({"erros": erros}), 400

    treino = Treino(usuario_id=usuario.id, nome=nome, objetivo=objetivo, ativo=True)
    db.session.add(treino)
    db.session.flush()  # garante treino.id antes de criar os exercícios

    for ex in exercicios_validados:
        db.session.add(Exercicio(treino_id=treino.id, **ex))

    db.session.commit()

    return jsonify({"mensagem": "Treino criado com sucesso.", "treino": _serializar_treino(treino)}), 201


@admin_treinos_bp.put("/admin/treinos/<int:treino_id>")
def atualizar_treino(treino_id):
    """
    Atualiza nome, objetivo e/ou lista de exercícios de um treino.
    Se 'exercicios' for enviado, a lista antiga é substituída pela
    nova (mais simples e previsível do que tentar casar item a item).
    """
    erro = _requer_admin()
    if erro:
        return erro

    treino = Treino.query.get(treino_id)
    if not treino:
        return jsonify({"erro": "Treino não encontrado."}), 404

    data = request.get_json(silent=True) or {}
    erros = {}

    if "nome" in data:
        nome = (data.get("nome") or "").strip()
        if not nome:
            erros["nome"] = "Nome do treino é obrigatório."
        else:
            treino.nome = nome

    if "objetivo" in data:
        treino.objetivo = (data.get("objetivo") or "").strip() or None

    if "ativo" in data:
        treino.ativo = bool(data.get("ativo"))

    exercicios_validados = None
    if "exercicios" in data:
        exercicios_validados, erro_exercicios = _validar_exercicios(data.get("exercicios") or [])
        if erro_exercicios:
            erros["exercicios"] = erro_exercicios

    if erros:
        db.session.rollback()
        return jsonify({"erros": erros}), 400

    if exercicios_validados is not None:
        Exercicio.query.filter_by(treino_id=treino.id).delete()
        db.session.flush()
        for ex in exercicios_validados:
            db.session.add(Exercicio(treino_id=treino.id, **ex))

    db.session.commit()

    return jsonify({"mensagem": "Treino atualizado com sucesso.", "treino": _serializar_treino(treino)}), 200


@admin_treinos_bp.delete("/admin/treinos/<int:treino_id>")
def excluir_treino(treino_id):
    """
    Exclui um treino e seus exercícios (cascade já configurado no
    model). Exclusão física — se preferir soft-delete, dá pra trocar
    por 'treino.ativo = False' no futuro.
    """
    erro = _requer_admin()
    if erro:
        return erro

    treino = Treino.query.get(treino_id)
    if not treino:
        return jsonify({"erro": "Treino não encontrado."}), 404

    db.session.delete(treino)
    db.session.commit()

    return jsonify({"mensagem": "Treino excluído com sucesso."}), 200