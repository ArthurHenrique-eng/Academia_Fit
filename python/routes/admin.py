from flask import Blueprint, request, jsonify, session
from werkzeug.security import check_password_hash

from models import (
    Administrador,
    Usuario,
    ContatoPersonal,
    PedidoProduto,
    Contato,
    Candidatura,
    NutricaoMensagem,
)

admin_bp = Blueprint("admin", __name__)


def _admin_logado():
    admin_id = session.get("admin_id")
    if not admin_id:
        return None
    return Administrador.query.get(admin_id)


def _requer_admin():
    """Retorna None se autenticado, ou a resposta 401 pronta se não."""
    if not _admin_logado():
        return jsonify({"erro": "Acesso restrito ao administrador."}), 401
    return None


@admin_bp.post("/admin/login")
def admin_login():
    data = request.get_json(silent=True) or {}
    login = (data.get("login") or "").strip()
    senha = data.get("senha") or ""

    if not login or not senha:
        return jsonify({"erro": "Login e senha são obrigatórios."}), 400

    admin = Administrador.query.filter_by(login=login).first()
    if not admin or not check_password_hash(admin.senha_hash, senha):
        return jsonify({"erro": "Login ou senha inválidos."}), 401

    # Sessão separada da de aluno (admin_id != usuario_id), então um
    # admin logado não é tratado como aluno em nenhum outro endpoint.
    session["admin_id"] = admin.id

    return jsonify({"mensagem": "Login realizado.", "login": admin.login}), 200


@admin_bp.post("/admin/logout")
def admin_logout():
    session.pop("admin_id", None)
    return jsonify({"mensagem": "Logout realizado."}), 200


@admin_bp.get("/admin/alunos")
def listar_alunos():
    """
    Lista todos os alunos cadastrados, com contadores rápidos de
    atividade (quantos contatos com personal e pedidos cada um tem)
    para a tela principal do painel.
    """
    erro = _requer_admin()
    if erro:
        return erro

    alunos = Usuario.query.order_by(Usuario.criado_em.desc()).all()

    return jsonify(
        [
            {
                "id": a.id,
                "nome": a.nome,
                "email": a.email,
                "plano": a.plano.slug if a.plano else None,
                "unidade": a.unidade.nome if a.unidade else None,
                "criadoEm": a.criado_em.isoformat() if a.criado_em else None,
                "contaAtiva": a.senha_hash is not None,
                "totalContatosPersonal": ContatoPersonal.query.filter_by(
                    usuario_id=a.id
                ).count(),
                "totalPedidos": PedidoProduto.query.filter_by(
                    usuario_id=a.id
                ).count(),
            }
            for a in alunos
        ]
    ), 200


@admin_bp.get("/admin/alunos/<int:usuario_id>")
def detalhe_aluno(usuario_id):
    """
    Linha do tempo completa de um aluno: dados da conta, personal
    trainers contatados, pedidos de produto e mensagens de contato
    geral que ele enviou (quando o e-mail bate com o cadastrado).
    """
    erro = _requer_admin()
    if erro:
        return erro

    aluno = Usuario.query.get(usuario_id)
    if not aluno:
        return jsonify({"erro": "Aluno não encontrado."}), 404

    contatos_personal = ContatoPersonal.query.filter_by(usuario_id=aluno.id).order_by(
        ContatoPersonal.criado_em.desc()
    ).all()
    pedidos = PedidoProduto.query.filter_by(usuario_id=aluno.id).order_by(PedidoProduto.criado_em.desc()).all()
    candidaturas = Candidatura.query.filter_by(email=aluno.email).order_by(
        Candidatura.criado_em.desc()
    ).all()
    contatos_gerais = Contato.query.filter_by(email=aluno.email).order_by(Contato.criado_em.desc()).all()
    mensagens_nutricao = NutricaoMensagem.query.filter_by(usuario_id=aluno.id).order_by(
        NutricaoMensagem.criado_em
    ).all()

    return jsonify(
        {
            "conta": {
                "id": aluno.id,
                "nome": aluno.nome,
                "email": aluno.email,
                "telefone": aluno.telefone,
                "plano": aluno.plano.slug if aluno.plano else None,
                "unidade": aluno.unidade.nome if aluno.unidade else None,
                "criadoEm": aluno.criado_em.isoformat() if aluno.criado_em else None,
                "temSenhaDefinida": aluno.senha_hash is not None,
            },
            "contatosPersonal": [
                {
                    "personalTrainer": c.personal_trainer.nome,
                    "objetivo": c.objetivo,
                    "mensagem": c.mensagem,
                    "criadoEm": c.criado_em.isoformat() if c.criado_em else None,
                }
                for c in contatos_personal
            ],
            "pedidos": [
                {
                    "produto": p.produto.nome,
                    "quantidade": p.quantidade,
                    "precoUnitario": float(p.preco_unitario),
                    "status": p.status,
                    "criadoEm": p.criado_em.isoformat() if p.criado_em else None,
                }
                for p in pedidos
            ],
            "candidaturasVaga": [
                {
                    "vaga": c.vaga.titulo,
                    "status": c.status,
                    "criadoEm": c.criado_em.isoformat() if c.criado_em else None,
                }
                for c in candidaturas
            ],
            "contatosGerais": [
                {
                    "assunto": c.assunto,
                    "mensagem": c.mensagem,
                    "respondido": c.respondido,
                    "criadoEm": c.criado_em.isoformat() if c.criado_em else None,
                }
                for c in contatos_gerais
            ],
            "totalMensagensNutricao": len(mensagens_nutricao),
        }
    ), 200