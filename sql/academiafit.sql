-- ============================================================
-- AcademiaFit — Schema MySQL
-- Modelado a partir do front-end real (html/css/js do repositório)
-- ============================================================

CREATE DATABASE IF NOT EXISTS academiafit
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE academiafit;

-- ------------------------------------------------------------
-- UNIDADES
-- Fixas nos <select> de matricula.html, contato.html e
-- trabalhe-conosco.html. Guardamos em tabela (não hardcoded)
-- para permitir abrir/fechar unidades sem tocar em código.
-- ------------------------------------------------------------
CREATE TABLE unidades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(40) NOT NULL UNIQUE,   -- ex: 'contagem-centro', 'bh-savassi'
    nome VARCHAR(120) NOT NULL,         -- ex: 'AcademiaFit Contagem Centro'
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

INSERT INTO unidades (slug, nome) VALUES
('contagem-centro', 'AcademiaFit Contagem Centro'),
('eldorado',        'AcademiaFit Eldorado'),
('ressaca',         'AcademiaFit Ressaca'),
('betim-centro',    'AcademiaFit Betim Centro'),
('bh-savassi',      'AcademiaFit BH Savassi'),
('bh-pampulha',     'AcademiaFit BH Pampulha');

-- ------------------------------------------------------------
-- PLANOS
-- Os 3 planos exibidos em matricula.html (radio "plano").
-- O nutricao.js consulta /api/usuario/plano e compara com
-- 'pro' — então o slug 'pro' precisa existir exatamente assim.
-- ------------------------------------------------------------
CREATE TABLE planos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(30) NOT NULL UNIQUE,   -- 'premium' | 'black' | 'pro'
    nome VARCHAR(60) NOT NULL,
    preco DECIMAL(10,2) NOT NULL,
    descricao VARCHAR(255),
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

INSERT INTO planos (slug, nome, preco, descricao) VALUES
('premium', 'Premium', 69.99,  '1 unidade, musculação e app de treino.'),
('black',   'Black',   99.90,  'Todas as unidades e aulas ilimitadas.'),
('pro',     'Pro',     149.50, 'Personal trainer e nutricionista inclusos.');

-- ------------------------------------------------------------
-- USUARIOS (alunos com login)
-- Necessário pois nutricao.js chama /api/usuario/plano e
-- /api/nutricao/chat pressupondo uma sessão autenticada.
-- ------------------------------------------------------------
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    cpf CHAR(11) NOT NULL UNIQUE,        -- salvo sem máscara (só dígitos)
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255),            -- NULL até o usuário definir senha (matricula.html ainda não pede senha)
    telefone VARCHAR(20),
    data_nascimento DATE,
    genero ENUM('feminino','masculino','outro','nao-informar'),
    unidade_id INT,
    plano_id INT,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (unidade_id) REFERENCES unidades(id) ON DELETE SET NULL,
    FOREIGN KEY (plano_id) REFERENCES planos(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- MATRICULAS
-- Resultado do fluxo em 3 etapas de matricula.html/matricula.js.
-- Guarda o registro da matrícula em si (histórico), separado da
-- conta de usuário — uma pessoa pode matricular, trocar de plano
-- ou reativar depois, e queremos o histórico completo.
-- ------------------------------------------------------------
CREATE TABLE matriculas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    unidade_id INT NOT NULL,
    plano_id INT NOT NULL,
    status ENUM('ativa','cancelada','expirada') NOT NULL DEFAULT 'ativa',
    data_inicio DATE NOT NULL DEFAULT (CURRENT_DATE),
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (unidade_id) REFERENCES unidades(id) ON DELETE RESTRICT,
    FOREIGN KEY (plano_id) REFERENCES planos(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- CONTATOS
-- Formulário genérico de contato.html — POST /api/contato
-- (endpoint já chamado de verdade pelo contato.js).
-- ------------------------------------------------------------
CREATE TABLE contatos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefone VARCHAR(20),
    unidade_id INT,                     -- pode ser NULL ("qualquer unidade")
    assunto ENUM('planos','matricula','unidades','financeiro','elogio-critica','outro') NOT NULL,
    mensagem TEXT NOT NULL,
    respondido BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (unidade_id) REFERENCES unidades(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- PERSONAL TRAINERS
-- Hoje hardcoded no HTML (6 cards fixos em personal.html).
-- Movendo para tabela para permitir CRUD real depois.
-- ------------------------------------------------------------
CREATE TABLE personal_trainers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    anos_experiencia INT NOT NULL,
    foco VARCHAR(150) NOT NULL,          -- ex: 'Ganho de massa muscular'
    avaliacao_media DECIMAL(2,1) NOT NULL DEFAULT 5.0,
    total_avaliacoes INT NOT NULL DEFAULT 0,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

INSERT INTO personal_trainers (nome, anos_experiencia, foco, avaliacao_media, total_avaliacoes) VALUES
('Carlos Silva',   8, 'Ganho de massa muscular',              5.0, 24),
('Marina Costa',   6, 'Perda de peso e condicionamento',      5.0, 18),
('João Santos',    5, 'Mobilidade e funcionalidade',          4.0, 15),
('Ana Oliveira',   7, 'Flexibilidade e bem-estar',            5.0, 21),
('Lucas Martins',  4, 'Treino intenso e rápido',              5.0, 19),
('Beatriz Alves',  9, 'Programa personalizado com nutrição',  5.0, 27);

-- ------------------------------------------------------------
-- CONTATOS_PERSONAL
-- Modal de personal.html — formulário ainda não conectado no
-- front (comentário indica futuro POST /api/contato-personal).
-- ------------------------------------------------------------
CREATE TABLE contatos_personal (
    id INT AUTO_INCREMENT PRIMARY KEY,
    personal_trainer_id INT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    objetivo ENUM('musculacao','perda_peso','resistencia','flexibilidade','rehab','outros') NOT NULL,
    mensagem TEXT NOT NULL,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (personal_trainer_id) REFERENCES personal_trainers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- PRODUTOS
-- Catálogo de produtos.html (filtro por categoria no front).
-- ------------------------------------------------------------
CREATE TABLE produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    categoria ENUM('alimentacao','equipamentos','suplementos') NOT NULL,
    nome VARCHAR(120) NOT NULL,
    descricao TEXT,
    preco DECIMAL(10,2) NOT NULL,
    emoji VARCHAR(8),                   -- ícone usado no lugar de foto (ex: '🥚')
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO produtos (categoria, nome, descricao, preco, emoji) VALUES
('alimentacao', 'Ovos Caipiras',     'Caixa com 30 ovos frescos e naturais. Excelente fonte de proteína.', 18.90, '🥚'),
('alimentacao', 'Peito de Frango',   '1kg de peito de frango desfiado e congelado. Proteína pura.',        24.90, '🍗'),
('alimentacao', 'Mix de Vegetais',   '500g de vegetais congelados mistos. Vitaminas e minerais essenciais.', 12.90, '🥗'),
('alimentacao', 'Arroz Integral',    '5kg de arroz integral. Carboidrato de qualidade e fibras.',          22.50, '🍚'),
('alimentacao', 'Amendoim Torrado',  '1kg de amendoim torrado sem sal. Gorduras boas e proteína.',         15.90, '🥜');

-- ------------------------------------------------------------
-- VAGAS
-- Vagas de trabalhe-conosco.html (13 títulos fixos hoje no HTML).
-- ------------------------------------------------------------
CREATE TABLE vagas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    area ENUM('treino','saude','atendimento','administrativo','operacional') NOT NULL,
    titulo VARCHAR(120) NOT NULL,
    descricao TEXT NOT NULL,
    local_trabalho VARCHAR(150),         -- ex: 'Todas as unidades', 'Contagem e Betim'
    carga_horaria VARCHAR(100),          -- ex: 'Meio período ou integral'
    requisito VARCHAR(150),              -- ex: 'CREF ativo obrigatório'
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- CANDIDATURAS
-- POST /api/vagas/candidaturas — endpoint já chamado de verdade
-- pelo trabalhe-conosco.js.
-- ------------------------------------------------------------
CREATE TABLE candidaturas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vaga_id INT NOT NULL,
    unidade_interesse_id INT,            -- pode ser NULL ('qualquer'/'sede')
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    curriculo_link VARCHAR(255),
    mensagem TEXT NOT NULL,
    status ENUM('recebida','em-analise','entrevista','aprovada','recusada') NOT NULL DEFAULT 'recebida',
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vaga_id) REFERENCES vagas(id) ON DELETE CASCADE,
    FOREIGN KEY (unidade_interesse_id) REFERENCES unidades(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- NUTRICAO_MENSAGENS
-- Histórico do chat de nutrição (exclusivo plano Pro).
-- POST /api/nutricao/chat — endpoint já chamado de verdade.
-- ------------------------------------------------------------
CREATE TABLE nutricao_mensagens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    remetente ENUM('usuario','nutricionista') NOT NULL,
    mensagem TEXT NOT NULL,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Índices auxiliares de consulta frequente
-- ------------------------------------------------------------
CREATE INDEX idx_matriculas_usuario ON matriculas(usuario_id);
CREATE INDEX idx_candidaturas_vaga ON candidaturas(vaga_id);
CREATE INDEX idx_nutricao_usuario ON nutricao_mensagens(usuario_id, criado_em);
CREATE INDEX idx_produtos_categoria ON produtos(categoria);
