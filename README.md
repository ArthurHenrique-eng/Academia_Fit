## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Principais funcionalidades](#principais-funcionalidades)
- [Perfis de acesso](#perfis-de-acesso)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Banco de dados](#banco-de-dados)
- [Como executar](#como-executar)
- [Configuração do `.env`](#configuração-do-env)
- [API](#api)
- [Fluxos principais](#fluxos-principais)
- [Credenciais de desenvolvimento](#credenciais-de-desenvolvimento)
- [CORS e portas](#cors-e-portas)
- [Segurança](#segurança)
- [Solução de problemas](#solução-de-problemas)
- [Melhorias futuras](#melhorias-futuras)
- [Status do projeto](#status-do-projeto)


## Sobre o projeto

O **AcademiaFit** simula uma plataforma digital de uma rede de academias.

A aplicação permite que visitantes conheçam a academia, consultem planos e unidades, realizem matrícula, entrem em contato e enviem candidaturas para vagas.

Depois da autenticação, o sistema oferece recursos específicos para cada perfil:

### Aluno

- Login e logout.
- Definição de senha.
- Visualização de plano e unidade.
- Dashboard pessoal.
- Cálculo de IMC.
- Cadastro de altura.
- Registro de evolução física.
- Visualização de treinos e exercícios.
- Consulta de pedidos de produtos.
- Contato com personal trainer.
- Histórico de mensagens de nutrição.

### Administrador

- Login administrativo.
- Visualização de alunos.
- Consulta dos dados de um aluno.
- Cadastro de personal trainers.
- Edição de personal trainers.
- Exclusão de personal trainers.
- Gerenciamento de treinos dos alunos.
- Cadastro, edição e exclusão de treinos.
- Cadastro de exercícios dentro dos treinos.

### Personal Trainer

- Login próprio.
- Painel exclusivo.
- Visualização dos contatos recebidos.
- Resposta a solicitações de alunos.
- Acompanhamento dos alunos relacionados ao atendimento.

### Público

- Página inicial.
- Consulta de personal trainers.
- Matrícula.
- Contato.
- Produtos.
- Nutrição.
- Trabalhe conosco.
- Envio de candidatura para vagas.


## Principais funcionalidades

| Módulo | Funcionalidades |
|---|---|
| Autenticação | Login, logout e definição de senha |
| Alunos | Cadastro, plano, unidade e informações pessoais |
| Matrículas | Solicitação de matrícula com unidade e plano |
| Dashboard | Informações do aluno e recursos pessoais |
| Treinos | Criação de treinos e exercícios |
| Evolução | Registro de peso, gordura e cintura |
| IMC | Cálculo do índice de massa corporal |
| Personal Trainer | Listagem, contato e painel |
| Nutrição | Chat/histórico de mensagens |
| Produtos | Catálogo e pedidos |
| Contato | Envio de mensagens para a academia |
| Trabalhe Conosco | Vagas e candidaturas |
| Administração | Gerenciamento de alunos, personais e treinos |


## Perfis de acesso

O sistema trabalha principalmente com três perfis:

```text
                    ┌──────────────────────┐
                    │      AcademiaFit     │
                    └──────────┬───────────┘
                               │
             ┌─────────────────┼─────────────────┐
             │                 │                 │
             ▼                 ▼                 ▼
       ┌───────────┐     ┌─────────────┐    ┌────────────┐
       │   Aluno   │     │Administrador│    │ Personal   │
       └─────┬─────┘     └──────┬──────┘    │ Trainer    │
             │                  │           └──────┬─────┘
             ▼                  ▼                  ▼
        Dashboard          Gestão do sistema   Painel próprio
        IMC/evolução       Alunos              Mensagens
        Treinos            Personais
        Produtos           Treinos
        Nutrição
```


## Tecnologias utilizadas

<img src="https://skillicons.dev/icons?i=python,cs,html,css,js,flask,mysql"/>


## Diagrama de Classes

```mermaid
classDiagram

    class Usuario {
        +int id
        +string nome
        +string email
        +string senha_hash
        +string tipo
        +boolean ativo
        +datetime data_cadastro
    }

    class Administrador {
        +int id
        +int nivel_acesso
    }

    class PersonalTrainer {
        +int id
        +string nome
        +string email
        +string senha_hash
        +string cref
        +string especialidade
        +string bio
        +string imagem_perfil
        +boolean ativo
    }

    Usuario <|-- Administrador
    Usuario <|-- PersonalTrainer

    class Unidade {
        +int id
        +string nome
        +string endereco
        +string telefone
        +boolean ativa
    }

    class Plano {
        +int id
        +string nome
        +string descricao
        +decimal preco
        +int duracao_meses
        +boolean ativo
    }

    class Matricula {
        +int id
        +int usuario_id
        +int plano_id
        +date data_inicio
        +date data_fim
        +string status
        +string forma_pagamento
        +decimal valor
    }

    class Treino {
        +int id
        +int aluno_id
        +int personal_id
        +string titulo
        +string observacoes
        +date data_inicio
        +boolean ativo
    }

    class Exercicio {
        +int id
        +int treino_id
        +string nome
        +int series
        +int repeticoes
        +decimal carga
        +string observacoes
    }

    class EvolucaoFisica {
        +int id
        +int usuario_id
        +decimal peso
        +decimal gordura_corporal
        +decimal cintura
        +decimal braco
        +string observacoes
        +datetime registrado_em
    }

    class AvaliacaoFisica {
        +int id
        +int usuario_id
        +decimal peso
        +decimal altura
        +decimal imc
        +decimal gordura_corporal
        +decimal massa_magra
        +string observacoes
        +datetime data_avaliacao
    }

    class Produto {
        +int id
        +string nome
        +string descricao
        +decimal preco
        +string imagem
        +int estoque
        +string categoria
        +boolean ativo
    }

    class Pedido {
        +int id
        +int usuario_id
        +datetime criado_em
        +string status
        +decimal total
    }

    class PedidoItem {
        +int id
        +int pedido_id
        +int produto_id
        +int quantidade
        +decimal preco_unitario
        +decimal subtotal
    }

    class AlunoPersonal {
        +int id
        +int aluno_id
        +int personal_id
        +datetime data_inicio
        +boolean ativo
    }

    class ContatoPersonal {
        +int id
        +int aluno_id
        +int personal_id
        +string assunto
        +string mensagem
        +string resposta
        +string status
        +datetime criado_em
    }

    class NutricaoMensagem {
        +int id
        +int usuario_id
        +string remetente
        +text mensagem
        +datetime criado_em
    }

    class Contato {
        +int id
        +string nome
        +string email
        +string telefone
        +string assunto
        +text mensagem
        +string unidade
        +datetime data_envio
    }

    class Vaga {
        +int id
        +string titulo
        +string departamento
        +string tipo
        +string descricao
        +string requisitos
        +boolean ativa
        +datetime data_publicacao
    }

    class Candidatura {
        +int id
        +int vaga_id
        +string nome
        +string email
        +string telefone
        +string curriculo
        +datetime data_candidatura
        +string status
    }

    Usuario "N" --> "1" Unidade : pertence
    Usuario "N" --> "1" Plano : possui

    Usuario "1" --> "N" Matricula : realiza
    Plano "1" --> "N" Matricula : utilizado

    Usuario "1" --> "N" Treino : possui
    PersonalTrainer "1" --> "N" Treino : cria
    Treino "1" *-- "N" Exercicio : contém

    Usuario "1" --> "N" EvolucaoFisica : registra
    Usuario "1" --> "N" AvaliacaoFisica : realiza

    Usuario "1" --> "N" Pedido : realiza
    Pedido "1" *-- "N" PedidoItem : contém
    Produto "1" --> "N" PedidoItem : pertence

    Usuario "1" --> "N" AlunoPersonal : possui
    PersonalTrainer "1" --> "N" AlunoPersonal : acompanha

    Usuario "1" --> "N" ContatoPersonal : envia
    PersonalTrainer "1" --> "N" ContatoPersonal : recebe

    Usuario "1" --> "N" NutricaoMensagem : envia

    Vaga "1" --> "N" Candidatura : recebe
```

## Banco de dados

O arquivo `sql/academiafit.sql` cria o banco completo:

```text
academiafit
│
├── administradores
├── unidades
├── planos
├── usuarios
├── matriculas
├── personal_trainers
├── aluno_personal
├── treinos
├── exercicios
├── evolucao_fisica
├── produtos
├── pedidos_produto
├── conversas
├── mensagens_chat
├── contatos_personal
├── nutricao_mensagens
├── contatos
├── vagas
└── candidaturas
```

### Principais relacionamentos

```text
usuarios
   │
   ├──────────────► unidades
   │
   ├──────────────► planos
   │
   ├──────────────► matriculas
   │
   ├──────────────► evolucao_fisica
   │
   ├──────────────► pedidos_produto
   │
   ├──────────────► treinos
   │                     │
   │                     └──────► exercicios
   │
   └──────────────► aluno_personal
                          │
                          └──────► personal_trainers
```

As relações utilizam **chaves estrangeiras**, com regras como `ON DELETE CASCADE`, `ON DELETE SET NULL` e `ON DELETE RESTRICT`, dependendo da entidade.


# Como executar

### 1. Pré-requisitos

Antes de executar o projeto, instale:

- Python 3.10+ recomendado
- MySQL 8+
- VS Code recomendado
- Extensão Live Server, caso queira executar o front-end separadamente


### 2. Clone ou extraia o projeto

Depois de obter o projeto:

```bash
git clone <URL_DO_REPOSITORIO>
cd Academia_Fit-main
```

Se o projeto estiver em `.zip`, extraia a pasta e abra-a no VS Code.


### 3. Crie o banco MySQL

Abra o MySQL Workbench, terminal do MySQL ou uma extensão de banco no VS Code.

Execute:

```sql
SOURCE sql/academiafit.sql;
```

Ou abra o arquivo:

```text
sql/academiafit.sql
```

e execute todo o conteúdo.

O script cria automaticamente:

```text
academiafit
```



### 4. Crie o ambiente virtual Python

Entre na pasta do back-end:

```bash
cd python
```

Crie o ambiente virtual:

#### Windows

```bash
python -m venv venv
```

Ative:

```bash
venv\Scripts\activate
```

#### PowerShell

```powershell
.\venv\Scripts\Activate.ps1
```



### 5. Instale as dependências

Com o ambiente virtual ativado:

```bash
pip install -r requirements.txt
```

As principais dependências são:

```text
Flask==3.0.3
Flask-SQLAlchemy==3.1.1
Flask-Cors==4.0.1
PyMySQL==1.1.1
python-dotenv==1.0.1
Werkzeug==3.0.4
```



# Configuração do `.env`

Crie um arquivo:

```text
python/.env
```

Exemplo:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha
DB_NAME=academiafit
SECRET_KEY=uma_chave_secreta
```

Caso seu MySQL esteja utilizando outra porta, altere:

```env
DB_PORT=3307
```

por exemplo.

O arquivo `config.py` lê essas variáveis usando `python-dotenv`.

### Importante

Não coloque senhas reais, chaves secretas ou credenciais de produção no GitHub.

O `.env` deve estar no `.gitignore`.



# Iniciando o back-end

Dentro de:

```text
python/
```

execute:

```bash
python app.py
```

O Flask será iniciado por padrão em:

```text
http://127.0.0.1:5000
```

Endpoint de teste:

```text
/api/health
```

A URL completa será:

```text
http://127.0.0.1:5000/api/health
```

Resposta esperada:

```json
{
  "status": "ok"
}
```



# Iniciando o front-end

O projeto possui páginas HTML independentes.

Uma forma prática durante o desenvolvimento é utilizar o **Live Server** do VS Code.

Abra:

```text
html/index.html
```

e execute com:

```text
Open with Live Server
```

Normalmente o front-end ficará em:

```text
http://127.0.0.1:5500
```

O front-end então realiza requisições para:

```text
http://127.0.0.1:5000/api
```


# API

Todas as Blueprints Flask são registradas com o prefixo:

```text
/api
```

Portanto, por exemplo:

```python
@auth_bp.post("/auth/login")
```

fica disponível em:

```text
POST /api/auth/login
```

## Autenticação

| Método | Endpoint | Função |
|---|---|---|
| POST | `/api/auth/login` | Login do aluno |
| POST | `/api/auth/logout` | Logout do aluno |
| POST | `/api/auth/definir-senha` | Define senha do aluno |
| GET | `/api/usuario/plano` | Consulta plano do usuário |

## Dashboard

| Método | Endpoint | Função |
|---|---|---|
| GET | `/api/dashboard` | Dados do dashboard |
| POST | `/api/evolucao-fisica` | Registra evolução |
| GET | `/api/dashboard/imc` | Calcula/consulta IMC |
| POST | `/api/usuario/altura` | Atualiza altura |
| GET | `/api/meus-pedidos` | Lista pedidos do aluno |
| GET | `/api/meus-contatos-personal` | Lista contatos com personal |
| GET | `/api/nutricao/historico` | Histórico de nutrição |

## Administrador

| Método | Endpoint | Função |
|---|---|---|
| POST | `/api/admin/login` | Login administrativo |
| POST | `/api/admin/logout` | Logout administrativo |
| GET | `/api/admin/alunos` | Lista alunos |
| GET | `/api/admin/alunos/<id>` | Detalhes do aluno |
| GET | `/api/admin/personal-trainers` | Lista personais |
| POST | `/api/admin/personal-trainers` | Cria personal |
| PUT | `/api/admin/personal-trainers/<id>` | Atualiza personal |
| DELETE | `/api/admin/personal-trainers/<id>` | Remove personal |
| GET | `/api/admin/alunos/<id>/treinos` | Lista treinos do aluno |
| POST | `/api/admin/treinos` | Cria treino |
| PUT | `/api/admin/treinos/<id>` | Atualiza treino |
| DELETE | `/api/admin/treinos/<id>` | Remove treino |

## Personal Trainer

| Método | Endpoint | Função |
|---|---|---|
| GET | `/api/personal-trainers` | Lista personais |
| POST | `/api/contato-personal` | Envia contato para personal |
| POST | `/api/personal/login` | Login do personal |
| POST | `/api/personal/logout` | Logout do personal |
| GET | `/api/personal/painel` | Dados do painel |
| POST | `/api/personal/mensagens/<id>/responder` | Responde mensagem |

## Produtos

| Método | Endpoint | Função |
|---|---|---|
| GET | `/api/produtos` | Lista produtos |
| POST | `/api/produtos/pedidos` | Cria pedido |

## Nutrição

| Método | Endpoint | Função |
|---|---|---|
| POST | `/api/nutricao/chat` | Envia mensagem de nutrição |

## Matrícula

| Método | Endpoint | Função |
|---|---|---|
| POST | `/api/matriculas` | Envia matrícula |

## Contato

| Método | Endpoint | Função |
|---|---|---|
| POST | `/api/contato` | Envia contato |

## Trabalhe Conosco

| Método | Endpoint | Função |
|---|---|---|
| GET | `/api/vagas` | Lista vagas |
| POST | `/api/vagas/candidaturas` | Envia candidatura |


# Fluxos principais

## Matrícula

```text
Visitante
   │
   ▼
matricula.html
   │
   ▼
Seleciona unidade + plano
   │
   ▼
Envia formulário
   │
   ▼
POST /api/matriculas
   │
   ▼
MySQL
   │
   ▼
Usuário / Matrícula
```

## Login do aluno

```text
login.html
    │
    ▼
POST /api/auth/login
    │
    ▼
Flask valida credenciais
    │
    ▼
Session
    │
    ▼
dashboard.html
```

## Administração de treinos

```text
Administrador
      │
      ▼
admin-dashboard.html
      │
      ▼
Seleciona aluno
      │
      ▼
POST /api/admin/treinos
      │
      ▼
treinos
      │
      ▼
exercicios
      │
      ▼
Aluno visualiza no dashboard
```

## Contato com personal

```text
Aluno
 │
 ▼
personal.html
 │
 ▼
Seleciona personal
 │
 ▼
POST /api/contato-personal
 │
 ▼
contatos_personal
 │
 ▼
Painel do Personal
 │
 ▼
Resposta
 │
 ▼
Dashboard do Aluno
```



# Credenciais de desenvolvimento

As credenciais abaixo são as presentes no projeto fornecido e devem ser tratadas apenas como **credenciais de teste/desenvolvimento**.

## Administrador

```text
Login: admin
Senha: admin123
```

## Personal Trainer

O banco possui personais de exemplo como:

```text
carlos
marina
joao
ana
lucas
beatriz
```

As senhas de teste correspondentes estão definidas pelos hashes presentes no banco e pela documentação original do projeto.

## Aluno

A documentação original do projeto também possui um usuário de teste para aluno.

### Atenção

Não utilize essas credenciais em produção. Em um ambiente real, todas as senhas devem ser alteradas e armazenadas somente como hashes seguros.


# CORS e portas

Durante o desenvolvimento, é comum o front-end e o back-end estarem em portas diferentes:

```text
Front-end
http://127.0.0.1:5500

        │
        │ CORS
        ▼

Back-end
http://127.0.0.1:5000
```

O Flask está configurado com:

```python
CORS(app, supports_credentials=True)
```

Isso é importante porque a aplicação utiliza sessão/cookies para autenticação.

### Erro comum

Se aparecer:

```text
Access to fetch at 'http://127.0.0.1:5000/...'
from origin 'http://127.0.0.1:5500'
has been blocked by CORS policy
```

verifique:

1. Se o Flask está realmente executando.
2. Se a URL usada no JavaScript está correta.
3. Se o endpoint existe.
4. Se o método HTTP está correto.
5. Se `supports_credentials=True` está configurado.
6. Se o navegador está acessando o front-end pelo endereço esperado.



# Erros comuns

## `ERR_CONNECTION_REFUSED`

Normalmente significa que o Flask não está executando na porta configurada.

Verifique:

```bash
python app.py
```

E teste:

```text
http://127.0.0.1:5000/api/health
```



## `404 Not Found`

Indica que a URL solicitada não existe.

Confira se o JavaScript está utilizando o prefixo:

```text
/api
```

Exemplo correto:

```javascript
fetch("http://127.0.0.1:5000/api/admin/alunos")
```



## `405 Method Not Allowed`

Significa que o endpoint existe, mas o método utilizado está incorreto.

Por exemplo, se a API espera:

```text
POST /api/auth/login
```

não utilize:

```text
GET /api/auth/login
```



## Erro de conexão com MySQL

Confira no `.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha
DB_NAME=academiafit
```

Também confirme se o serviço MySQL está ativo.



# Segurança

O projeto já possui alguns mecanismos importantes:

- Senhas armazenadas como hashes.
- Sessões Flask para autenticação.
- Chaves estrangeiras no banco.
- Separação de rotas por módulo.
- Variáveis de ambiente para configuração.
- Controle de acesso em rotas administrativas.



# Organização do back-end

A aplicação utiliza **Blueprints** para separar responsabilidades.

```text
routes/
│
├── auth.py
│   └── autenticação do aluno
│
├── admin.py
│   └── autenticação e consulta administrativa
│
├── admin_personal.py
│   └── CRUD de personal trainers
│
├── admin_treinos.py
│   └── gerenciamento de treinos
│
├── dashboard.py
│   └── dashboard, IMC e evolução
│
├── personal.py
│   └── listagem e contato com personal
│
├── personal_auth.py
│   └── autenticação e painel do personal
│
├── produtos.py
│   └── produtos e pedidos
│
├── nutricao.py
│   └── mensagens de nutrição
│
├── matriculas.py
│   └── matrículas
│
├── contato.py
│   └── formulário de contato
│
└── vagas.py
    └── vagas e candidaturas
```

Essa organização facilita a manutenção e evita concentrar todas as rotas em um único arquivo.



# Modelos do SQLAlchemy

O arquivo `models.py` representa as principais entidades do banco através do SQLAlchemy.

Entre os modelos estão:

```text
Administrador
Unidade
Plano
Usuario
Matricula
Contato
PersonalTrainer
ContatoPersonal
Produto
Vaga
Candidatura
Treino
Exercicio
EvolucaoFisica
PedidoProduto
NutricaoMensagem
```

O banco SQL também contém estruturas para conversas e mensagens de chat.



# Desenvolvimento

Uma rotina recomendada durante o desenvolvimento:

### Terminal 1 — MySQL

Mantenha o serviço MySQL ativo.

### Terminal 2 — Flask

```bash
cd python
venv\Scripts\activate
python app.py
```

### Terminal 3 — Front-end

Abra o projeto pelo Live Server do VS Code.



# Teste rápido da API

Depois de iniciar o Flask:

```text
GET http://127.0.0.1:5000/api/health
```

Resultado esperado:

```json
{
  "status": "ok"
}
```

Se esse endpoint responder corretamente, o servidor Flask está funcionando.


# Status do projeto

**AcademiaFit — Prptótipo Desenvolvido.**

O projeto já possui uma estrutura funcional de front-end, API Flask, autenticação, banco MySQL e módulos para alunos, administradores, personal trainers, produtos, nutrição, matrículas, contatos e vagas.

A aplicação foi estruturada para continuar recebendo novos módulos e melhorias sem precisar concentrar toda a lógica em um único arquivo.





<div align="center">

<h2> Arthur Henrique | ArthurHenrique-eng </h2>

<a href="https://arthurhenrique-eng.github.io/">
<img src="https://img.shields.io/badge/Portfólio-181717?style=for-the-badge&logo=google-chrome&logoColor=white"/>
</a>
<a href="https://github.com/ArthurHenrique-eng">
<img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github"/>
</a>
<a href="https://www.linkedin.com/in/arthur-barbosa-38564b371/">
<img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin"/>
</a>
<a href="mailto:arthurhpb7@gmail.com">
<img src="https://img.shields.io/badge/Gmail-EA4335?style=for-the-badge&logo=gmail&logoColor=white"/>
</a>

**Obrigado!**

</div>


---


##### ADMINISTRADOR (único)
- Login: admin
- Senha: admin123

##### PERSONAIS (somente com login do administrador cria-se novos personais)
- Logins:
    <p> personal@academiafit.com (teste) </p>

    <p> anaoliveira@academiafit.com </p>
    <p> beatrizalves@academiafit.com </p>
    <p> carlossilva@academiafit.com </p>
    <p> joaosantos@academiafit.com </p>
    <p> lucasmartins@academiafit.com </p>
    <p> marinacosta@academiafit.com </p>

- Senhas: 
    <p> personal123 (teste) </p>

    <p> anaoliveira </p>
    <p> beatrizalves </p>
    <p> carlossilva </p>
    <p> joaosantos </p>
    <p> lucasmartins </p>
    <p> marinacosta </p>

##### NUTRICIONISTAS 
- Logins: a ser implementado
- Senhas: a ser implementado

##### ALUNOS ACADEMIAFIT (habilitado para novos usuários)