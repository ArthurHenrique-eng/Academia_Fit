from datetime import datetime, date
from extensions import db


class Administrador(db.Model):
    __tablename__ = "administradores"

    id = db.Column(db.Integer, primary_key=True)
    login = db.Column(db.String(50), unique=True, nullable=False)
    senha_hash = db.Column(db.String(255), nullable=False)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)


class Unidade(db.Model):
    __tablename__ = "unidades"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(40), unique=True, nullable=False)
    nome = db.Column(db.String(120), nullable=False)
    ativo = db.Column(db.Boolean, nullable=False, default=True)


class Plano(db.Model):
    __tablename__ = "planos"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(30), unique=True, nullable=False)
    nome = db.Column(db.String(60), nullable=False)
    preco = db.Column(db.Numeric(10, 2), nullable=False)
    descricao = db.Column(db.String(255))
    ativo = db.Column(db.Boolean, nullable=False, default=True)


class Usuario(db.Model):
    __tablename__ = "usuarios"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    cpf = db.Column(db.String(11), unique=True, nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    senha_hash = db.Column(db.String(255), nullable=True)
    telefone = db.Column(db.String(20))
    data_nascimento = db.Column(db.Date)
    altura_cm = db.Column(db.Numeric(5, 1), nullable=True)
    genero = db.Column(
        db.Enum("feminino", "masculino", "outro", "nao-informar", name="genero_enum")
    )
    unidade_id = db.Column(db.Integer, db.ForeignKey("unidades.id"))
    plano_id = db.Column(db.Integer, db.ForeignKey("planos.id"))
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)
    atualizado_em = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    unidade = db.relationship("Unidade")
    plano = db.relationship("Plano")


class Matricula(db.Model):
    __tablename__ = "matriculas"

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False)
    unidade_id = db.Column(db.Integer, db.ForeignKey("unidades.id"), nullable=False)
    plano_id = db.Column(db.Integer, db.ForeignKey("planos.id"), nullable=False)
    status = db.Column(
        db.Enum("ativa", "cancelada", "expirada", name="matricula_status_enum"),
        nullable=False,
        default="ativa",
    )
    data_inicio = db.Column(db.Date, default=date.today)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    usuario = db.relationship("Usuario")
    unidade = db.relationship("Unidade")
    plano = db.relationship("Plano")


class Contato(db.Model):
    __tablename__ = "contatos"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), nullable=False)
    telefone = db.Column(db.String(20))
    unidade_id = db.Column(db.Integer, db.ForeignKey("unidades.id"))
    assunto = db.Column(
        db.Enum(
            "planos", "matricula", "unidades", "financeiro", "elogio-critica", "outro",
            name="contato_assunto_enum",
        ),
        nullable=False,
    )
    mensagem = db.Column(db.Text, nullable=False)
    respondido = db.Column(db.Boolean, nullable=False, default=False)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)


class PersonalTrainer(db.Model):
    __tablename__ = "personal_trainers"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    # Login próprio do personal trainer. Nulo até o admin cadastrar
    # as credenciais de acesso (personal criado só com dados
    # públicos ainda não tem login liberado).
    login = db.Column(db.String(50), unique=True, nullable=True)
    email = db.Column(db.String(150), nullable=True)
    senha_hash = db.Column(db.String(255), nullable=True)
    anos_experiencia = db.Column(db.Integer, nullable=False)
    foco = db.Column(db.String(150), nullable=False)
    avaliacao_media = db.Column(db.Numeric(2, 1), nullable=False, default=5.0)
    total_avaliacoes = db.Column(db.Integer, nullable=False, default=0)
    ativo = db.Column(db.Boolean, nullable=False, default=True)


class ContatoPersonal(db.Model):
    __tablename__ = "contatos_personal"

    id = db.Column(db.Integer, primary_key=True)
    personal_trainer_id = db.Column(db.Integer, db.ForeignKey("personal_trainers.id"), nullable=False)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"))
    nome = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), nullable=False)
    telefone = db.Column(db.String(20), nullable=False)
    objetivo = db.Column(
        db.Enum(
            "musculacao", "perda_peso", "resistencia", "flexibilidade", "rehab", "outros",
            name="objetivo_enum",
        ),
        nullable=False,
    )
    mensagem = db.Column(db.Text, nullable=False)
    # Resposta do personal trainer, visível pro aluno no dashboard.
    resposta = db.Column(db.Text, nullable=True)
    respondido_em = db.Column(db.DateTime, nullable=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    personal_trainer = db.relationship("PersonalTrainer")
    usuario = db.relationship("Usuario")


class Produto(db.Model):
    __tablename__ = "produtos"

    id = db.Column(db.Integer, primary_key=True)
    categoria = db.Column(
        db.Enum("alimentacao", "equipamentos", "suplementos", name="produto_categoria_enum"),
        nullable=False,
    )
    nome = db.Column(db.String(120), nullable=False)
    descricao = db.Column(db.Text)
    preco = db.Column(db.Numeric(10, 2), nullable=False)
    emoji = db.Column(db.String(8))
    ativo = db.Column(db.Boolean, nullable=False, default=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)


class Vaga(db.Model):
    __tablename__ = "vagas"

    id = db.Column(db.Integer, primary_key=True)
    area = db.Column(
        db.Enum(
            "treino", "saude", "atendimento", "administrativo", "operacional",
            name="vaga_area_enum",
        ),
        nullable=False,
    )
    titulo = db.Column(db.String(120), nullable=False)
    descricao = db.Column(db.Text, nullable=False)
    local_trabalho = db.Column(db.String(150))
    carga_horaria = db.Column(db.String(100))
    requisito = db.Column(db.String(150))
    ativa = db.Column(db.Boolean, nullable=False, default=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)


class Candidatura(db.Model):
    __tablename__ = "candidaturas"

    id = db.Column(db.Integer, primary_key=True)
    vaga_id = db.Column(db.Integer, db.ForeignKey("vagas.id"), nullable=False)
    unidade_interesse_id = db.Column(db.Integer, db.ForeignKey("unidades.id"))
    nome = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), nullable=False)
    telefone = db.Column(db.String(20), nullable=False)
    curriculo_link = db.Column(db.String(255))
    mensagem = db.Column(db.Text, nullable=False)
    status = db.Column(
        db.Enum(
            "recebida", "em-analise", "entrevista", "aprovada", "recusada",
            name="candidatura_status_enum",
        ),
        nullable=False,
        default="recebida",
    )
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    vaga = db.relationship("Vaga")
    unidade_interesse = db.relationship("Unidade")


class Treino(db.Model):
    __tablename__ = "treinos"

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False)
    nome = db.Column(db.String(120), nullable=False)
    objetivo = db.Column(db.String(150))
    ativo = db.Column(db.Boolean, nullable=False, default=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    exercicios = db.relationship(
        "Exercicio", backref="treino", order_by="Exercicio.ordem", cascade="all, delete-orphan"
    )


class Exercicio(db.Model):
    __tablename__ = "exercicios"

    id = db.Column(db.Integer, primary_key=True)
    treino_id = db.Column(db.Integer, db.ForeignKey("treinos.id"), nullable=False)
    nome = db.Column(db.String(120), nullable=False)
    series = db.Column(db.Integer, nullable=False)
    repeticoes = db.Column(db.String(20), nullable=False)
    carga_kg = db.Column(db.Numeric(6, 2))
    ordem = db.Column(db.Integer, nullable=False, default=0)


class EvolucaoFisica(db.Model):
    __tablename__ = "evolucao_fisica"

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False)
    peso_kg = db.Column(db.Numeric(5, 2), nullable=False)
    percentual_gordura = db.Column(db.Numeric(4, 1))
    medida_cintura_cm = db.Column(db.Numeric(5, 1))
    registrado_em = db.Column(db.Date, default=date.today)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)


class PedidoProduto(db.Model):
    __tablename__ = "pedidos_produto"

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False)
    produto_id = db.Column(db.Integer, db.ForeignKey("produtos.id"), nullable=False)
    quantidade = db.Column(db.Integer, nullable=False, default=1)
    preco_unitario = db.Column(db.Numeric(10, 2), nullable=False)
    status = db.Column(
        db.Enum("pendente", "confirmado", "cancelado", name="pedido_status_enum"),
        nullable=False,
        default="pendente",
    )
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    usuario = db.relationship("Usuario")
    produto = db.relationship("Produto")


class NutricaoMensagem(db.Model):
    __tablename__ = "nutricao_mensagens"

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False)
    remetente = db.Column(
        db.Enum("usuario", "nutricionista", name="nutricao_remetente_enum"), nullable=False
    )
    mensagem = db.Column(db.Text, nullable=False)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)