from flask import Blueprint, request, jsonify, session

from extensions import db
from models import Usuario, NutricaoMensagem

nutricao_bp = Blueprint("nutricao", __name__)


@nutricao_bp.post("/nutricao/chat")
def chat():
    """
    O comentário em nutricao.js é explícito: o front-end só libera o
    chat visualmente, mas a validação de verdade (impedir mensagens
    de quem não é Pro) tem que acontecer aqui no servidor.
    """
    usuario_id = session.get("usuario_id")
    if not usuario_id:
        return jsonify({"erro": "Não autenticado."}), 401

    usuario = Usuario.query.get(usuario_id)
    if not usuario:
        session.clear()
        return jsonify({"erro": "Não autenticado."}), 401

    if not usuario.plano or usuario.plano.slug != "pro":
        return jsonify({"erro": "Chat de nutrição disponível apenas no plano Pro."}), 403

    data = request.get_json(silent=True) or {}
    texto = (data.get("mensagem") or "").strip()
    if not texto:
        return jsonify({"erro": "Mensagem vazia."}), 400

    msg_usuario = NutricaoMensagem(usuario_id=usuario.id, remetente="usuario", mensagem=texto)
    db.session.add(msg_usuario)

    resposta = gerar_resposta(texto)

    msg_resposta = NutricaoMensagem(usuario_id=usuario.id, remetente="nutricionista", mensagem=resposta)
    db.session.add(msg_resposta)

    db.session.commit()

    return jsonify({"resposta": resposta}), 200


def gerar_resposta(mensagem_usuario: str) -> str:
    """
    Placeholder simples enquanto não há nutricionista humano ou IA
    conectada de verdade. Troque esta função pela integração real
    (ex: um profissional respondendo, ou um modelo de IA) quando o
    projeto avançar pra essa etapa.
    """
    return (
        "Obrigado pela mensagem! Um nutricionista da AcademiaFit vai "
        "analisar o que você escreveu e te responder em breve por aqui."
    )
