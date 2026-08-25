-- ============================================================
-- AcademiaFit — Banco de Dados MySQL COMPLETO
-- ============================================================
-- Perfis:
--   1. Administrador
--   2. Aluno
--   3. Personal Trainer
--
-- Funcionalidades:
--   - Login de administrador
--   - Login de aluno
--   - Login de personal
--   - Matrícula pública
--   - Unidades e planos
--   - Cadastro de personal pelo administrador
--   - Vínculo aluno ↔ personal
--   - Treinos personalizados
--   - Exercícios dos treinos
--   - Evolução física
--   - Cálculo de IMC
--   - Produtos e pedidos
--   - Chat aluno ↔ personal
--   - Chat de nutrição
--   - Contatos
--   - Trabalhe conosco
-- ============================================================



DROP DATABASE IF EXISTS academiafit;

CREATE DATABASE academiafit
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE academiafit;


-- ============================================================
-- ADMINISTRADORES
-- ============================================================

CREATE TABLE administradores (
    id INT AUTO_INCREMENT PRIMARY KEY,

    login VARCHAR(50) NOT NULL UNIQUE,

    senha_hash VARCHAR(255) NOT NULL,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


INSERT INTO administradores (
    login,
    senha_hash
) VALUES (
    'admin',
    'scrypt:32768:8:1$dEioVb3nI1jilkqv$67ebc1bb38e7329ec1a78888f77bdef251f5920b5a061d0af885ed1a12eef95a719ed073f9b8a39dbba09144b52b21294dc321a97ab505e4e20a2ba32b19bc8f'
);


-- ============================================================
-- UNIDADES
-- ============================================================

CREATE TABLE unidades (
    id INT AUTO_INCREMENT PRIMARY KEY,

    slug VARCHAR(40) NOT NULL UNIQUE,

    nome VARCHAR(120) NOT NULL,

    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;


INSERT INTO unidades (
    slug,
    nome
) VALUES
(
    'contagem-centro',
    'AcademiaFit Contagem Centro'
),
(
    'eldorado',
    'AcademiaFit Eldorado'
),
(
    'ressaca',
    'AcademiaFit Ressaca'
),
(
    'betim-centro',
    'AcademiaFit Betim Centro'
),
(
    'bh-savassi',
    'AcademiaFit BH Savassi'
),
(
    'bh-pampulha',
    'AcademiaFit BH Pampulha'
);


-- ============================================================
-- PLANOS
-- ============================================================

CREATE TABLE planos (
    id INT AUTO_INCREMENT PRIMARY KEY,

    slug VARCHAR(30) NOT NULL UNIQUE,

    nome VARCHAR(60) NOT NULL,

    preco DECIMAL(10,2) NOT NULL,

    descricao VARCHAR(255),

    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;


INSERT INTO planos (
    slug,
    nome,
    preco,
    descricao
) VALUES
(
    'premium',
    'Premium',
    69.99,
    '1 unidade, musculação e app de treino.'
),
(
    'black',
    'Black',
    99.90,
    'Todas as unidades e aulas ilimitadas.'
),
(
    'pro',
    'Pro',
    149.50,
    'Personal trainer e nutricionista inclusos.'
);


-- ============================================================
-- USUÁRIOS / ALUNOS
-- ============================================================

CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,

    nome VARCHAR(120) NOT NULL,

    cpf CHAR(11) NOT NULL UNIQUE,

    email VARCHAR(150) NOT NULL UNIQUE,

    senha_hash VARCHAR(255),

    telefone VARCHAR(20),

    data_nascimento DATE,

    altura_cm DECIMAL(5,1),

    genero ENUM(
        'feminino',
        'masculino',
        'outro',
        'nao-informar'
    ),

    unidade_id INT,

    plano_id INT,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    atualizado_em DATETIME
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_usuario_unidade
        FOREIGN KEY (unidade_id)
        REFERENCES unidades(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_usuario_plano
        FOREIGN KEY (plano_id)
        REFERENCES planos(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;


-- ============================================================
-- MATRÍCULAS
-- ============================================================

CREATE TABLE matriculas (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    unidade_id INT NOT NULL,

    plano_id INT NOT NULL,

    status ENUM(
        'ativa',
        'cancelada',
        'expirada'
    ) NOT NULL DEFAULT 'ativa',

    data_inicio DATE NOT NULL DEFAULT (CURRENT_DATE),

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_matricula_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_matricula_unidade
        FOREIGN KEY (unidade_id)
        REFERENCES unidades(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_matricula_plano
        FOREIGN KEY (plano_id)
        REFERENCES planos(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;


-- ============================================================
-- PERSONAL TRAINERS
-- ============================================================

CREATE TABLE personal_trainers (
    id INT AUTO_INCREMENT PRIMARY KEY,

    nome VARCHAR(120) NOT NULL,

    login VARCHAR(50) NOT NULL UNIQUE,

    email VARCHAR(150) NOT NULL UNIQUE,

    senha_hash VARCHAR(255) NOT NULL,

    anos_experiencia INT NOT NULL DEFAULT 0,

    foco VARCHAR(150) NOT NULL,

    avaliacao_media DECIMAL(2,1) NOT NULL DEFAULT 5.0,

    total_avaliacoes INT NOT NULL DEFAULT 0,

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


INSERT INTO personal_trainers (
    nome,
    login,
    email,
    senha_hash,
    anos_experiencia,
    foco,
    avaliacao_media,
    total_avaliacoes
) VALUES
(
    'Carlos Silva',
    'carlos',
    'carlos@academiafit.com',
    'scrypt:32768:8:1$phmZRkmgOpJ8FHcT$9a3ed01cb3068b33dcb395fe974802f6508f8d50ead9519b700400382ecc4a8dd16ffc3ca89388bf1b00063c1f307a7db7e3ebbbff6c642ffa5154c3ee6d570d',
    8,
    'Ganho de massa muscular',
    5.0,
    24
),
(
    'Marina Costa',
    'marina',
    'marina@academiafit.com',
    'scrypt:32768:8:1$xBGc9zbChm5fjp83$760c4229680b2bcc5f67795e5eadb508d051616bdea426109cf400ce541e48859b81e93f6231f1260745aa1555e5eaa9d0374a4f54e4a75de680237705d97809',
    6,
    'Perda de peso e condicionamento',
    5.0,
    18
),
(
    'João Santos',
    'joao',
    'joao@academiafit.com',
    'scrypt:32768:8:1$70GSOegPDyRkwHrs$ef0826d7a31177db8266f5c11a274bea3fd787b07851a0693db5ccea7e8fa4bc332f43a19900bd5d107cf7ac53e9345bb6d4091b8f4bd7c93a873a1dd03c3961',
    5,
    'Mobilidade e funcionalidade',
    4.0,
    15
),
(
    'Ana Oliveira',
    'ana',
    'ana@academiafit.com',
    'scrypt:32768:8:1$4WOSYat78licu3w3$6dd76f7b1fa49079067269e9b660886a1042fb4248420be256abfe44f80f7623a3f8dae84d8cea0f7c6c1f478af54e448249440e85026320530e57a2fc3fc5f2',
    7,
    'Flexibilidade e bem-estar',
    5.0,
    21
),
(
    'Lucas Martins',
    'lucas',
    'lucas@academiafit.com',
    'scrypt:32768:8:1$bUslAWzNQ3kUAaOJ$0b1f848aabb893a6d4599f6a12ce571a8fcef3d7539b64f43d324fd2614788139242d3c40b587cb606f0c328837f290678f96d8096247116ca9c4b9467762828',
    'Treino intenso e rápido',
    5.0,
    19
),
(
    'Beatriz Alves',
    'beatriz',
    'beatriz@academiafit.com',
    'scrypt:32768:8:1$NS4RG3cLJJSlcomw$45e5e2179e933fa78939a48485866824b958ed18aceb9f57377c320b6d90bb416adff7489df1d21be2de52c7d3818929817fd5ef9f0c45612844ccffa67a1159',
    9,
    'Programa personalizado com nutrição',
    5.0,
    27
);


-- ============================================================
-- VÍNCULO ALUNO ↔ PERSONAL
-- ============================================================

CREATE TABLE aluno_personal (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    personal_trainer_id INT NOT NULL,

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    data_inicio DATE NOT NULL DEFAULT (CURRENT_DATE),

    data_fim DATE NULL,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_aluno_personal_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_aluno_personal_personal
        FOREIGN KEY (personal_trainer_id)
        REFERENCES personal_trainers(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_aluno_personal (
        usuario_id,
        personal_trainer_id
    )
) ENGINE=InnoDB;


-- ============================================================
-- TREINOS
-- ============================================================

CREATE TABLE treinos (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    personal_trainer_id INT NOT NULL,

    nome VARCHAR(120) NOT NULL,

    objetivo VARCHAR(150),

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    atualizado_em DATETIME
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_treino_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_treino_personal
        FOREIGN KEY (personal_trainer_id)
        REFERENCES personal_trainers(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- ============================================================
-- EXERCÍCIOS
-- ============================================================

CREATE TABLE exercicios (
    id INT AUTO_INCREMENT PRIMARY KEY,

    treino_id INT NOT NULL,

    nome VARCHAR(120) NOT NULL,

    series INT NOT NULL,

    repeticoes VARCHAR(20) NOT NULL,

    carga_kg DECIMAL(6,2),

    ordem INT NOT NULL DEFAULT 0,

    CONSTRAINT fk_exercicio_treino
        FOREIGN KEY (treino_id)
        REFERENCES treinos(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- ============================================================
-- EVOLUÇÃO FÍSICA
-- ============================================================

CREATE TABLE evolucao_fisica (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    peso_kg DECIMAL(5,2) NOT NULL,

    percentual_gordura DECIMAL(4,1),

    medida_cintura_cm DECIMAL(5,1),

    registrado_em DATE DEFAULT (CURRENT_DATE),

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_evolucao_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- ============================================================
-- PRODUTOS
-- ============================================================

CREATE TABLE produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,

    categoria ENUM(
        'alimentacao',
        'equipamentos',
        'suplementos'
    ) NOT NULL,

    nome VARCHAR(120) NOT NULL,

    descricao TEXT,

    preco DECIMAL(10,2) NOT NULL,

    emoji VARCHAR(8),

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


INSERT INTO produtos (
    categoria,
    nome,
    descricao,
    preco,
    emoji
) VALUES

(
    'alimentacao',
    'Ovos Caipiras',
    'Caixa com 30 ovos frescos e naturais. Excelente fonte de proteína.',
    18.90,
    '🥚'
),

(
    'alimentacao',
    'Peito de Frango',
    '1kg de peito de frango desfiado e congelado. Proteína pura.',
    24.90,
    '🍗'
),

(
    'alimentacao',
    'Mix de Vegetais',
    '500g de vegetais congelados mistos. Vitaminas e minerais essenciais.',
    12.90,
    '🥗'
),

(
    'alimentacao',
    'Arroz Integral',
    '5kg de arroz integral. Carboidrato de qualidade e fibras.',
    22.50,
    '🍚'
),

(
    'alimentacao',
    'Amendoim Torrado',
    '1kg de amendoim torrado sem sal. Gorduras boas e proteína.',
    15.90,
    '🥜'
),

(
    'alimentacao',
    'Banana Orgânica',
    'Cacho com 6 bananas. Potássio e carboidratos naturais.',
    8.90,
    '🍌'
),

(
    'suplementos',
    'Whey Protein',
    '1kg de Whey Protein Concentrado. Sabor chocolate.',
    89.90,
    '🏋️'
),

(
    'suplementos',
    'Creatina Monohidratada',
    '300g de Creatina 100% pura.',
    49.90,
    '💪'
),

(
    'suplementos',
    'BCAA',
    '250g de BCAA 4:1:1.',
    59.90,
    '⚡'
),

(
    'suplementos',
    'Pré-Treino',
    '300g de Pré-Treino.',
    74.90,
    '🔥'
),

(
    'suplementos',
    'Multivitamínico',
    '60 cápsulas. Vitaminas e minerais essenciais.',
    39.90,
    '🥤'
),

(
    'suplementos',
    'Ômega 3',
    '120 cápsulas.',
    44.90,
    '💊'
),

(
    'equipamentos',
    'Mochila Academia',
    'Mochila resistente com compartimentos.',
    79.90,
    '🎒'
),

(
    'equipamentos',
    'Tênis Academia',
    'Tênis profissional com amortecimento.',
    189.90,
    '🥾'
),

(
    'equipamentos',
    'Relógio Inteligente',
    'Monitor cardíaco e passos.',
    249.90,
    '⏱️'
),

(
    'equipamentos',
    'Luvas de Musculação',
    'Par de luvas com proteção.',
    54.90,
    '🧤'
),

(
    'equipamentos',
    'Camiseta Academia',
    'Camiseta dry-fit.',
    49.90,
    '🎽'
),

(
    'equipamentos',
    'Boné Esportivo',
    'Boné anti-UV com ajuste regulável.',
    39.90,
    '🎩'
);


-- ============================================================
-- PEDIDOS DE PRODUTOS
-- ============================================================

CREATE TABLE pedidos_produto (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    produto_id INT NOT NULL,

    quantidade INT NOT NULL DEFAULT 1,

    preco_unitario DECIMAL(10,2) NOT NULL,

    status ENUM(
        'pendente',
        'confirmado',
        'cancelado'
    ) NOT NULL DEFAULT 'pendente',

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_pedido_produto
        FOREIGN KEY (produto_id)
        REFERENCES produtos(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;


-- ============================================================
-- CONVERSAS ALUNO ↔ PERSONAL
-- ============================================================

CREATE TABLE conversas (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    personal_trainer_id INT NOT NULL,

    criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    atualizada_em DATETIME
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    ativa BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT fk_conversa_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_conversa_personal
        FOREIGN KEY (personal_trainer_id)
        REFERENCES personal_trainers(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_conversa_aluno_personal (
        usuario_id,
        personal_trainer_id
    )
) ENGINE=InnoDB;


-- ============================================================
-- MENSAGENS DO CHAT
-- ============================================================

CREATE TABLE mensagens_chat (
    id INT AUTO_INCREMENT PRIMARY KEY,

    conversa_id INT NOT NULL,

    remetente_tipo ENUM(
        'aluno',
        'personal'
    ) NOT NULL,

    remetente_id INT NOT NULL,

    mensagem TEXT NOT NULL,

    lida BOOLEAN NOT NULL DEFAULT FALSE,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_mensagem_conversa
        FOREIGN KEY (conversa_id)
        REFERENCES conversas(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- ============================================================
-- CONTATOS COM PERSONAL
-- ============================================================

CREATE TABLE contatos_personal (
    id INT AUTO_INCREMENT PRIMARY KEY,

    personal_trainer_id INT NOT NULL,

    usuario_id INT NULL,

    nome VARCHAR(120) NOT NULL,

    email VARCHAR(150) NOT NULL,

    telefone VARCHAR(20) NOT NULL,

    objetivo ENUM(
        'musculacao',
        'perda_peso',
        'resistencia',
        'flexibilidade',
        'rehab',
        'outros'
    ) NOT NULL,

    mensagem TEXT NOT NULL,

    resposta TEXT NULL,

    respondido_em DATETIME NULL,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_contato_personal
        FOREIGN KEY (personal_trainer_id)
        REFERENCES personal_trainers(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_contato_personal_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;


-- ============================================================
-- CHAT DE NUTRIÇÃO
-- ============================================================

CREATE TABLE nutricao_mensagens (
    id INT AUTO_INCREMENT PRIMARY KEY,

    usuario_id INT NOT NULL,

    remetente ENUM(
        'usuario',
        'nutricionista'
    ) NOT NULL,

    mensagem TEXT NOT NULL,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_nutricao_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- ============================================================
-- CONTATOS
-- ============================================================

CREATE TABLE contatos (
    id INT AUTO_INCREMENT PRIMARY KEY,

    nome VARCHAR(120) NOT NULL,

    email VARCHAR(150) NOT NULL,

    telefone VARCHAR(20),

    unidade_id INT,

    assunto ENUM(
        'planos',
        'matricula',
        'unidades',
        'financeiro',
        'elogio-critica',
        'outro'
    ) NOT NULL,

    mensagem TEXT NOT NULL,

    respondido BOOLEAN NOT NULL DEFAULT FALSE,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_contato_unidade
        FOREIGN KEY (unidade_id)
        REFERENCES unidades(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;


-- ============================================================
-- VAGAS
-- ============================================================

CREATE TABLE vagas (
    id INT AUTO_INCREMENT PRIMARY KEY,

    area ENUM(
        'treino',
        'saude',
        'atendimento',
        'administrativo',
        'operacional'
    ) NOT NULL,

    titulo VARCHAR(120) NOT NULL,

    descricao TEXT NOT NULL,

    local_trabalho VARCHAR(150),

    carga_horaria VARCHAR(100),

    requisito VARCHAR(150),

    ativa BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


INSERT INTO vagas (
    area,
    titulo,
    descricao,
    local_trabalho,
    carga_horaria,
    requisito
) VALUES

(
    'treino',
    'Personal Trainer',
    'Monta e acompanha treinos personalizados, orienta alunos na execução dos exercícios e ajuda a alcançar metas com segurança.',
    'Todas as unidades',
    'Meio período ou integral',
    'CREF ativo obrigatório'
),

(
    'treino',
    'Instrutor de Musculação',
    'Acompanha o piso de musculação, corrige postura e execução e dá suporte aos alunos.',
    'Contagem e Betim',
    'Escalas de 6h',
    'Educação Física (cursando ou formado)'
),

(
    'treino',
    'Instrutor de Aulas Coletivas',
    'Ministra aulas de spinning, jump, funcional e afins.',
    'BH Savassi e BH Pampulha',
    'Horários fixos por aula',
    'Certificação na modalidade'
),

(
    'saude',
    'Nutricionista',
    'Atende alunos do plano Pro e monta planos alimentares.',
    'Remoto + plantão presencial',
    'Meio período',
    'CRN ativo obrigatório'
),

(
    'atendimento',
    'Recepcionista',
    'Recebe alunos e visitantes e auxilia no atendimento.',
    'Todas as unidades',
    'Escalas manhã/tarde/noite',
    'Ensino médio completo'
),

(
    'atendimento',
    'Consultor de Vendas',
    'Apresenta os planos e conduz visitas guiadas.',
    'Todas as unidades',
    'Integral',
    'Experiência com vendas é um diferencial'
),

(
    'operacional',
    'Auxiliar de Limpeza',
    'Mantém as áreas da academia limpas e organizadas.',
    'Todas as unidades',
    'Escalas manhã/tarde',
    'Não exige experiência prévia'
),

(
    'operacional',
    'Técnico de Manutenção',
    'Realiza manutenção preventiva e corretiva.',
    'Região metropolitana de BH',
    'Integral',
    'Experiência com equipamentos mecânicos'
),

(
    'administrativo',
    'Gerente de Unidade',
    'Responde pelos resultados da unidade e lidera a equipe.',
    'A definir',
    'Integral',
    'Experiência prévia em gestão'
),

(
    'administrativo',
    'Analista Financeiro',
    'Cuida do fluxo de caixa e relatórios financeiros.',
    'Sede administrativa',
    'Integral',
    'Formação em Administração, Contábeis ou afins'
),

(
    'administrativo',
    'Analista de Marketing',
    'Cuida das redes sociais e campanhas.',
    'Sede administrativa (híbrido)',
    'Integral',
    'Formação em Marketing, Publicidade ou afins'
),

(
    'atendimento',
    'Estagiário de Suporte ao Aluno',
    'Apoia o time de atendimento e organização das matrículas.',
    'Todas as unidades',
    'Meio período',
    'Cursando ensino superior'
),

(
    'atendimento',
    'Banco de talentos',
    'Cadastro geral para futuras oportunidades.',
    'A definir',
    'A definir',
    'Nenhum requisito específico'
);


-- ============================================================
-- CANDIDATURAS
-- ============================================================

CREATE TABLE candidaturas (
    id INT AUTO_INCREMENT PRIMARY KEY,

    vaga_id INT NOT NULL,

    unidade_interesse_id INT NULL,

    nome VARCHAR(120) NOT NULL,

    email VARCHAR(150) NOT NULL,

    telefone VARCHAR(20) NOT NULL,

    curriculo_link VARCHAR(255),

    mensagem TEXT NOT NULL,

    status ENUM(
        'recebida',
        'em-analise',
        'entrevista',
        'aprovada',
        'recusada'
    ) NOT NULL DEFAULT 'recebida',

    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_candidatura_vaga
        FOREIGN KEY (vaga_id)
        REFERENCES vagas(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_candidatura_unidade
        FOREIGN KEY (unidade_interesse_id)
        REFERENCES unidades(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;


-- ============================================================

CREATE INDEX idx_matriculas_usuario
    ON matriculas(usuario_id);

CREATE INDEX idx_matriculas_unidade
    ON matriculas(unidade_id);

CREATE INDEX idx_matriculas_plano
    ON matriculas(plano_id);


CREATE INDEX idx_aluno_personal_usuario
    ON aluno_personal(usuario_id);

CREATE INDEX idx_aluno_personal_personal
    ON aluno_personal(personal_trainer_id);


CREATE INDEX idx_treinos_usuario
    ON treinos(usuario_id);

CREATE INDEX idx_treinos_personal
    ON treinos(personal_trainer_id);


CREATE INDEX idx_exercicios_treino
    ON exercicios(treino_id);


CREATE INDEX idx_evolucao_usuario
    ON evolucao_fisica(usuario_id);

CREATE INDEX idx_evolucao_data
    ON evolucao_fisica(usuario_id, registrado_em);


CREATE INDEX idx_produtos_categoria
    ON produtos(categoria);


CREATE INDEX idx_pedidos_usuario
    ON pedidos_produto(usuario_id);

CREATE INDEX idx_pedidos_produto
    ON pedidos_produto(produto_id);


CREATE INDEX idx_conversas_usuario
    ON conversas(usuario_id);

CREATE INDEX idx_conversas_personal
    ON conversas(personal_trainer_id);


CREATE INDEX idx_mensagens_conversa
    ON mensagens_chat(conversa_id, criado_em);


CREATE INDEX idx_nutricao_usuario
    ON nutricao_mensagens(usuario_id, criado_em);


CREATE INDEX idx_candidaturas_vaga
    ON candidaturas(vaga_id);


-- ============================================================
-- ACADEMIAFIT
-- ============================================================



-- ============================================================
-- ARTHUR HENRIQUE - ArthurHenrique-eng 
-- ============================================================