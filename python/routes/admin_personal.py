from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash

from extensions import db
from models import Administrador, PersonalTrainer

admin_personal_bp = Blueprint("admin_personal", __name__)


def _requer_admin():
    admin_id = session.get("admin_id")
    if not admin_id or not Administrador.query.get(admin_id):
        return jsonify({"erro": "Acesso restrito ao administrador."}), 401
    return None


def _serializar_trainer(t: PersonalTrainer) -> dict:
    return {
        "id": t.id,
        "nome": t.nome,
        "login": t.login,
        "email": t.email,
        "temAcessoConfigurado": t.senha_hash is not None,
        "anosExperiencia": t.anos_experiencia,
        "foco": t.foco,
        "avaliacaoMedia": float(t.avaliacao_media),
        "totalAvaliacoes": t.total_avaliacoes,
        "ativo": t.ativo,
    }


@admin_personal_bp.get("/admin/personal-trainers")
def listar_todos_trainers():
    """Lista todos os personal trainers (ativos e inativos) pro painel admin."""
    erro = _requer_admin()
    if erro:
        return erro

    trainers = PersonalTrainer.query.order_by(PersonalTrainer.nome).all()
    return jsonify([_serializar_trainer(t) for t in trainers]), 200


@admin_personal_bp.post("/admin/personal-trainers")
def criar_trainer():
    """
    Cria um personal trainer. O login é opcional na criação — o
    admin pode cadastrar só os dados públicos (nome, foco,
    experiência) e definir o acesso depois, em outro momento.
    """
    erro = _requer_admin()
    if erro:
        return erro

    data = request.get_json(silent=True) or {}
    nome = (data.get("nome") or "").strip()
    foco = (data.get("foco") or "").strip()
    anos_experiencia = data.get("anosExperiencia")
    login = (data.get("login") or "").strip() or None
    email = (data.get("email") or "").strip() or None
    senha = data.get("senha") or None

    erros = {}
    if not nome:
        erros["nome"] = "Nome é obrigatório."
    if not foco:
        erros["foco"] = "Foco/especialidade é obrigatório."
    try:
        anos_experiencia = int(anos_experiencia)
        if anos_experiencia < 0:
            raise ValueError
    except (TypeError, ValueError):
        erros["anosExperiencia"] = "Anos de experiência inválido."

    if login and PersonalTrainer.query.filter_by(login=login).first():
        erros["login"] = "Já existe um personal com esse login."
    if login and not senha:
        erros["senha"] = "Defina uma senha para o login informado."
    if senha and len(senha) < 6:
        erros["senha"] = "A senha precisa ter pelo menos 6 caracteres."

    if erros:
        return jsonify({"erros": erros}), 400

    trainer = PersonalTrainer(
        nome=nome,
        foco=foco,
        anos_experiencia=anos_experiencia,
        login=login,
        email=email,
        senha_hash=generate_password_hash(senha) if (login and senha) else None,
        avaliacao_media=5.0,
        total_avaliacoes=0,
        ativo=True,
    )
    db.session.add(trainer)
    db.session.commit()

    return jsonify({"mensagem": "Personal trainer cadastrado com sucesso.", "trainer": _serializar_trainer(trainer)}), 201


@admin_personal_bp.put("/admin/personal-trainers/<int:trainer_id>")
def atualizar_trainer(trainer_id):
    """
    Atualiza dados públicos e/ou credenciais de acesso de um
    personal trainer já cadastrado. Envie 'senha' apenas quando
    quiser definir ou resetar a senha — do contrário ela é mantida.
    """
    erro = _requer_admin()
    if erro:
        return erro

    trainer = PersonalTrainer.query.get(trainer_id)
    if not trainer:
        return jsonify({"erro": "Personal trainer não encontrado."}), 404

    data = request.get_json(silent=True) or {}
    erros = {}

    if "nome" in data:
        nome = (data.get("nome") or "").strip()
        if not nome:
            erros["nome"] = "Nome é obrigatório."
        else:
            trainer.nome = nome

    if "foco" in data:
        foco = (data.get("foco") or "").strip()
        if not foco:
            erros["foco"] = "Foco/especialidade é obrigatório."
        else:
            trainer.foco = foco

    if "anosExperiencia" in data:
        try:
            anos = int(data.get("anosExperiencia"))
            if anos < 0:
                raise ValueError
            trainer.anos_experiencia = anos
        except (TypeError, ValueError):
            erros["anosExperiencia"] = "Anos de experiência inválido."

    if "ativo" in data:
        trainer.ativo = bool(data.get("ativo"))

    if "email" in data:
        trainer.email = (data.get("email") or "").strip() or None

    if "login" in data:
        novo_login = (data.get("login") or "").strip() or None
        if novo_login:
            conflito = PersonalTrainer.query.filter(
                PersonalTrainer.login == novo_login, PersonalTrainer.id != trainer.id
            ).first()
            if conflito:
                erros["login"] = "Já existe um personal com esse login."
            else:
                trainer.login = novo_login
        else:
            trainer.login = None
            trainer.senha_hash = None  # sem login, não faz sentido manter senha

    if "senha" in data and data.get("senha"):
        senha = data.get("senha")
        if len(senha) < 6:
            erros["senha"] = "A senha precisa ter pelo menos 6 caracteres."
        elif not trainer.login:
            erros["senha"] = "Defina um login antes de cadastrar a senha."
        else:
            trainer.senha_hash = generate_password_hash(senha)

    if erros:
        db.session.rollback()
        return jsonify({"erros": erros}), 400

    db.session.commit()

    return jsonify({"mensagem": "Personal trainer atualizado com sucesso.", "trainer": _serializar_trainer(trainer)}), 200


@admin_personal_bp.delete("/admin/personal-trainers/<int:trainer_id>")
def excluir_trainer(trainer_id):
    """
    Exclusão lógica (ativo=False), não física — preserva o histórico
    de contatos_personal já feitos com esse trainer.
    """
    erro = _requer_admin()
    if erro:
        return erro

    trainer = PersonalTrainer.query.get(trainer_id)
    if not trainer:
        return jsonify({"erro": "Personal trainer não encontrado."}), 404

    trainer.ativo = False
    db.session.commit()

    return jsonify({"mensagem": "Personal trainer desativado com sucesso."}), 200