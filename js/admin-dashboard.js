// ============================================
// ACADEMIAFIT — admin-dashboard.js
// ============================================

let TODOS_ALUNOS = [];

document.addEventListener('DOMContentLoaded', () => {
  carregarListaAlunos();
  initBusca();
  initLogout();
  initVoltarLista();
});

/* ============ VISÃO: LISTA DE ALUNOS ============ */
async function carregarListaAlunos() {
  const loadingState = document.getElementById('loading-state');
  const unauthorized = document.getElementById('unauthorized-state');
  const listaView = document.getElementById('lista-view');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/admin/alunos', {
      credentials: 'include'
    });

    if (response.status === 401) {
      loadingState.hidden = true;
      unauthorized.hidden = false;
      return;
    }

    if (!response.ok) {
      throw new Error('Falha ao buscar alunos');
    }

    TODOS_ALUNOS = await response.json();
    renderListaAlunos(TODOS_ALUNOS);

    loadingState.hidden = true;
    listaView.hidden = false;

  } catch (error) {
    console.error('Erro ao carregar alunos:', error);
    loadingState.textContent =
      'Não foi possível carregar os alunos agora. Tente novamente em instantes.';
  }
}

function renderListaAlunos(alunos) {
  const tbody = document.getElementById('alunos-tbody');
  const empty = document.getElementById('alunos-empty');
  document.getElementById('total-alunos').textContent =
    `${alunos.length} aluno${alunos.length === 1 ? '' : 's'} cadastrado${alunos.length === 1 ? '' : 's'}`;

  tbody.innerHTML = '';

  if (!alunos.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  alunos.forEach((aluno) => {
    const tr = document.createElement('tr');
    tr.className = 'is-clickable';
    tr.innerHTML = `
      <td>${aluno.nome}</td>
      <td>${aluno.email}</td>
      <td>${formatarPlano(aluno.plano)}</td>
      <td>${aluno.unidade || '—'}</td>
      <td>${badgeContaAtiva(aluno.contaAtiva)}</td>
      <td>${aluno.totalContatosPersonal}</td>
      <td>${aluno.totalPedidos}</td>
    `;
    tr.addEventListener('click', () => mostrarDetalheAluno(aluno.id));
    tbody.appendChild(tr);
  });
}

function initBusca() {
  const input = document.getElementById('busca-aluno');
  if (!input) return;

  input.addEventListener('input', () => {
    const termo = input.value.trim().toLowerCase();
    const filtrados = TODOS_ALUNOS.filter(
      (a) => a.nome.toLowerCase().includes(termo) || a.email.toLowerCase().includes(termo)
    );
    renderListaAlunos(filtrados);
  });
}

/* ============ VISÃO: DETALHE DO ALUNO ============ */
async function mostrarDetalheAluno(usuarioId) {
  document.getElementById('lista-view').hidden = true;
  document.getElementById('detalhe-view').hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  try {
    const response = await fetch(`http://127.0.0.1:5000/api/admin/alunos/${usuarioId}`, { credentials: 'include' });
    if (!response.ok) throw new Error('Falha ao buscar detalhe do aluno');

    const data = await response.json();
    renderDetalheAluno(data);
  } catch (error) {
    console.error('Erro ao carregar detalhe do aluno:', error);
    document.getElementById('timeline').innerHTML =
      '<p class="empty-state">Não foi possível carregar os dados deste aluno agora.</p>';
  }
}

function renderDetalheAluno(data) {
  const { conta } = data;

  document.getElementById('detalhe-nome').textContent = conta.nome;
  document.getElementById('detalhe-meta').textContent = `${conta.email}${conta.telefone ? ' · ' + conta.telefone : ''}`;
  document.getElementById('detalhe-plano').textContent = formatarPlano(conta.plano);
  document.getElementById('detalhe-unidade').textContent = conta.unidade || '—';
  document.getElementById('detalhe-conta-ativa').textContent = conta.temSenhaDefinida ? 'Sim' : 'Não';

  renderTimeline(data);
}

function renderTimeline(data) {
  const container = document.getElementById('timeline');
  const empty = document.getElementById('timeline-empty');
  container.innerHTML = '';

  const eventos = [];

  (data.contatosPersonal || []).forEach((c) =>
    eventos.push({
      data: c.criadoEm,
      html: `Contatou o personal <strong>${c.personalTrainer}</strong> (objetivo: ${formatarObjetivo(c.objetivo)}) — "${c.mensagem}"`,
    })
  );

  (data.pedidos || []).forEach((p) =>
    eventos.push({
      data: p.criadoEm,
      html: `Pediu <strong>${p.quantidade}x ${p.produto}</strong> — status: ${formatarStatusPedido(p.status)}`,
    })
  );

  (data.candidaturasVaga || []).forEach((c) =>
    eventos.push({
      data: c.criadoEm,
      html: `Candidatou-se à vaga <strong>${c.vaga}</strong> — status: ${formatarStatusCandidatura(c.status)}`,
    })
  );

  (data.contatosGerais || []).forEach((c) =>
    eventos.push({
      data: c.criadoEm,
      html: `Enviou uma mensagem de contato sobre <strong>${formatarAssunto(c.assunto)}</strong>${c.respondido ? ' (já respondida)' : ''}`,
    })
  );

  if (data.totalMensagensNutricao > 0) {
    eventos.push({
      data: null,
      html: `Trocou <strong>${data.totalMensagensNutricao}</strong> mensagem(ns) com o chat de nutrição`,
    });
  }

  if (!eventos.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  // Mais recentes primeiro (eventos sem data ficam no fim)
  eventos.sort((a, b) => {
    if (!a.data) return 1;
    if (!b.data) return -1;
    return new Date(b.data) - new Date(a.data);
  });

  eventos.forEach((ev) => {
    const item = document.createElement('div');
    item.className = 'timeline-item';
    item.innerHTML = `
      <p class="timeline-date">${ev.data ? formatarDataHora(ev.data) : ''}</p>
      <p class="timeline-content">${ev.html}</p>
    `;
    container.appendChild(item);
  });
}

/* ============ HELPERS DE FORMATAÇÃO ============ */
function formatarPlano(slug) {
  const nomes = { premium: 'Premium', black: 'Black', pro: 'Pro' };
  return nomes[slug] || '—';
}

function badgeContaAtiva(ativa) {
  return ativa
    ? '<span class="badge badge-active">Ativa</span>'
    : '<span class="badge badge-inactive">Sem senha</span>';
}

function formatarObjetivo(slug) {
  const nomes = {
    musculacao: 'Ganho de massa muscular',
    perda_peso: 'Perda de peso',
    resistencia: 'Resistência',
    flexibilidade: 'Flexibilidade',
    rehab: 'Reabilitação',
    outros: 'Outros',
  };
  return nomes[slug] || slug;
}

function formatarStatusPedido(status) {
  const nomes = { pendente: 'Pendente', confirmado: 'Confirmado', cancelado: 'Cancelado' };
  return nomes[status] || status;
}

function formatarStatusCandidatura(status) {
  const nomes = {
    recebida: 'Recebida',
    'em-analise': 'Em análise',
    entrevista: 'Entrevista',
    aprovada: 'Aprovada',
    recusada: 'Recusada',
  };
  return nomes[status] || status;
}

function formatarAssunto(slug) {
  const nomes = {
    planos: 'Planos',
    matricula: 'Matrícula',
    unidades: 'Unidades',
    financeiro: 'Financeiro',
    'elogio-critica': 'Elogio/Crítica',
    outro: 'Outro',
  };
  return nomes[slug] || slug;
}

function formatarDataHora(isoDateTime) {
  const d = new Date(isoDateTime);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/* ============ NAVEGAÇÃO ============ */
function initVoltarLista() {
  const link = document.getElementById('voltar-lista');
  if (!link) return;

  link.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('detalhe-view').hidden = true;
    document.getElementById('lista-view').hidden = false;
  });
}

function initLogout() {
  const btn = document.getElementById('logout-btn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    try {
      await fetch('http://127.0.0.1:5000/api/admin/logout', 
        { method: 'POST', credentials: 'include' });
    } catch (error) {
      console.error('Erro ao sair:', error);
    }
    window.location.href = '/html/admin-login.html';
  });
}