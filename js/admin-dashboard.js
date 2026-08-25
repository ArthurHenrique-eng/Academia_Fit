// ============================================
// ACADEMIAFIT — admin-dashboard.js
// ============================================

let TODOS_ALUNOS = [];
let ALUNO_ATUAL_ID = null; // aluno cujo detalhe está aberto (usado pelo CRUD de treinos)
let PERSONAL_CARREGADO = false; // evita recarregar a aba de personal toda vez que é clicada

document.addEventListener('DOMContentLoaded', () => {
  carregarListaAlunos();
  initBusca();
  initLogout();
  initVoltarLista();
  initTreinoModal();
  initSecoesAdmin();
  initPersonalModal();
});

/* ============ NAVEGAÇÃO ENTRE SEÇÕES (Alunos / Personal Trainers) ============ */
function initSecoesAdmin() {
  const nav = document.getElementById('admin-secoes');
  if (!nav) return;

  const botoes = Array.from(nav.querySelectorAll('[data-secao]'));
  const paineis = Array.from(document.querySelectorAll('[data-secao-painel]'));

  botoes.forEach((btn) => {
    btn.addEventListener('click', () => {
      const alvo = btn.dataset.secao;

      botoes.forEach((b) => b.classList.toggle('is-active', b === btn));
      paineis.forEach((p) => {
        p.hidden = p.dataset.secaoPainel !== alvo;
      });

      paineis.forEach((p) => {
        const ativo = p.dataset.secaoPainel === alvo;
          p.hidden = !ativo;
          p.classList.toggle('is-active', ativo);
      });

  

      // Ao trocar de seção a partir do detalhe de um aluno, volta
      // pra listagem em vez de deixar o detalhe "preso" escondido.
      if (alvo === 'alunos') {
        document.getElementById('detalhe-view').hidden = true;
        document.getElementById('lista-view').hidden = false;
      }

      if (alvo === 'personal' && !PERSONAL_CARREGADO) {
        PERSONAL_CARREGADO = true;
        carregarPersonalAdmin();
      }
    });
  });
}

/* ============ VISÃO: LISTA DE ALUNOS ============ */
async function carregarListaAlunos() {
  const loadingState = document.getElementById('loading-state');
  const unauthorized = document.getElementById('unauthorized-state');
  const listaView = document.getElementById('lista-view');
  const secoesNav = document.getElementById('admin-secoes');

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
    if (secoesNav) secoesNav.hidden = false;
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
  ALUNO_ATUAL_ID = usuarioId;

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

  carregarTreinosAdmin(usuarioId);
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

/* ============ TREINOS DO ALUNO (CRUD) ============ */
async function carregarTreinosAdmin(usuarioId) {
  const container = document.getElementById('treinos-admin-list');
  const empty = document.getElementById('treinos-admin-empty');

  try {
    const response = await fetch(`http://127.0.0.1:5000/api/admin/alunos/${usuarioId}/treinos`, {
      credentials: 'include'
    });
    if (!response.ok) throw new Error('Falha ao buscar treinos');

    const treinos = await response.json();
    renderTreinosAdmin(treinos, container, empty);
  } catch (error) {
    console.error('Erro ao carregar treinos do aluno:', error);
    container.innerHTML = '';
    empty.hidden = false;
    empty.textContent = 'Não foi possível carregar os treinos agora. Tente novamente em instantes.';
  }
}

function renderTreinosAdmin(treinos, container, empty) {
  container.innerHTML = '';

  if (!treinos.length) {
    empty.hidden = false;
    empty.textContent = 'Nenhum treino cadastrado pra este aluno ainda.';
    return;
  }
  empty.hidden = true;

  treinos.forEach((treino) => {
    const card = document.createElement('div');
    card.className = 'treino-admin-card';

    const exerciciosHtml = treino.exercicios.length
      ? treino.exercicios.map((ex) => `
          <div class="exercise-row">
            <span class="exercise-name">${ex.nome}</span>
            <span class="exercise-detail">${ex.series}x${ex.repeticoes}${ex.cargaKg ? ` — ${ex.cargaKg}kg` : ''}</span>
          </div>
        `).join('')
      : '<p class="empty-state">Sem exercícios cadastrados nesta ficha.</p>';

    card.innerHTML = `
      <div class="treino-admin-head">
        <div>
          <p class="workout-name">${treino.nome} ${treino.ativo ? '' : '<span class="badge badge-inactive">Inativo</span>'}</p>
          <p class="workout-objective">${treino.objetivo || ''}</p>
        </div>
        <div class="treino-admin-actions">
          <button class="btn btn-outline" data-editar="${treino.id}" type="button">Editar</button>
          <button class="btn btn-outline" data-excluir="${treino.id}" type="button">Excluir</button>
        </div>
      </div>
      <div class="treino-admin-exercicios">${exerciciosHtml}</div>
    `;

    card.querySelector('[data-editar]').addEventListener('click', () => abrirModalTreino(treino));
    card.querySelector('[data-excluir]').addEventListener('click', () => excluirTreino(treino.id, treino.nome));

    container.appendChild(card);
  });
}

async function excluirTreino(treinoId, nomeTreino) {
  if (!confirm(`Excluir o treino "${nomeTreino}"? Essa ação não pode ser desfeita.`)) return;

  try {
    const response = await fetch(`http://127.0.0.1:5000/api/admin/treinos/${treinoId}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      alert(data.erro || 'Não foi possível excluir o treino.');
      return;
    }

    carregarTreinosAdmin(ALUNO_ATUAL_ID);
  } catch (error) {
    console.error('Erro ao excluir treino:', error);
    alert('Não foi possível excluir agora. Tente novamente em instantes.');
  }
}

/* ---- Modal de criar/editar treino ---- */
function initTreinoModal() {
  const modal = document.getElementById('treino-modal');
  const closeBtn = document.getElementById('treino-modal-close');
  const openBtn = document.getElementById('novo-treino-btn');
  const form = document.getElementById('treino-form');
  const addExercicioBtn = document.getElementById('add-exercicio-btn');

  if (!modal || !form) return;

  const closeModal = () => {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  openBtn?.addEventListener('click', () => abrirModalTreino(null));
  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  addExercicioBtn.addEventListener('click', () => adicionarLinhaExercicio());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await salvarTreino();
  });

  window.__closeTreinoModal = closeModal;
}

function abrirModalTreino(treino) {
  const modal = document.getElementById('treino-modal');
  const title = document.getElementById('treino-modal-title');
  const idInput = document.getElementById('treino-id');
  const nomeInput = document.getElementById('treino-nome');
  const objetivoInput = document.getElementById('treino-objetivo');
  const ativoRow = document.getElementById('treino-ativo-row');
  const ativoInput = document.getElementById('treino-ativo');
  const nomeError = document.getElementById('treino-nome-error');
  const exerciciosError = document.getElementById('treino-exercicios-error');
  const exerciciosList = document.getElementById('exercicios-list');

  nomeError.textContent = '';
  exerciciosError.textContent = '';
  exerciciosList.innerHTML = '';

  if (treino) {
    title.textContent = `Editar treino — ${treino.nome}`;
    idInput.value = treino.id;
    nomeInput.value = treino.nome;
    objetivoInput.value = treino.objetivo || '';
    ativoRow.hidden = false;
    ativoInput.checked = treino.ativo;

    if (treino.exercicios.length) {
      treino.exercicios.forEach((ex) => adicionarLinhaExercicio(ex));
    } else {
      adicionarLinhaExercicio();
    }
  } else {
    title.textContent = 'Novo treino';
    idInput.value = '';
    nomeInput.value = '';
    objetivoInput.value = '';
    ativoRow.hidden = true;
    ativoInput.checked = true;
    adicionarLinhaExercicio();
  }

  modal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}

function adicionarLinhaExercicio(exercicio) {
  const template = document.getElementById('exercicio-row-template');
  const list = document.getElementById('exercicios-list');
  const clone = template.content.cloneNode(true);

  const nomeInput = clone.querySelector('.ex-nome');
  const seriesInput = clone.querySelector('.ex-series');
  const repeticoesInput = clone.querySelector('.ex-repeticoes');
  const cargaInput = clone.querySelector('.ex-carga');
  const removeBtn = clone.querySelector('.btn-remove-exercicio');

  if (exercicio) {
    nomeInput.value = exercicio.nome || '';
    seriesInput.value = exercicio.series || '';
    repeticoesInput.value = exercicio.repeticoes || '';
    cargaInput.value = exercicio.cargaKg ?? '';
  }

  const row = clone.querySelector('.exercicio-row-form');
  removeBtn.addEventListener('click', () => {
    // Sempre deixa pelo menos uma linha no formulário.
    if (list.children.length > 1) {
      row.remove();
    } else {
      nomeInput.value = '';
      seriesInput.value = '';
      repeticoesInput.value = '';
      cargaInput.value = '';
    }
  });

  list.appendChild(clone);
}

function coletarExerciciosDoFormulario() {
  const linhas = document.querySelectorAll('#exercicios-list .exercicio-row-form');
  const exercicios = [];

  linhas.forEach((linha) => {
    const nome = linha.querySelector('.ex-nome').value.trim();
    const series = linha.querySelector('.ex-series').value;
    const repeticoes = linha.querySelector('.ex-repeticoes').value.trim();
    const carga = linha.querySelector('.ex-carga').value;

    // Linha totalmente vazia é ignorada (não envia pro back-end).
    if (!nome && !series && !repeticoes && !carga) return;

    exercicios.push({
      nome,
      series: series ? Number(series) : null,
      repeticoes,
      cargaKg: carga ? Number(carga) : null,
    });
  });

  return exercicios;
}

async function salvarTreino() {
  const idInput = document.getElementById('treino-id');
  const nomeInput = document.getElementById('treino-nome');
  const objetivoInput = document.getElementById('treino-objetivo');
  const ativoInput = document.getElementById('treino-ativo');
  const ativoRow = document.getElementById('treino-ativo-row');
  const nomeError = document.getElementById('treino-nome-error');
  const exerciciosError = document.getElementById('treino-exercicios-error');

  nomeError.textContent = '';
  exerciciosError.textContent = '';

  const treinoId = idInput.value;
  const exercicios = coletarExerciciosDoFormulario();

  const payload = {
    nome: nomeInput.value.trim(),
    objetivo: objetivoInput.value.trim(),
    exercicios,
  };

  if (!treinoId) {
    payload.usuarioId = ALUNO_ATUAL_ID;
  } else if (!ativoRow.hidden) {
    payload.ativo = ativoInput.checked;
  }

  try {
    const url = treinoId
      ? `http://127.0.0.1:5000/api/admin/treinos/${treinoId}`
      : 'http://127.0.0.1:5000/api/admin/treinos';
    const method = treinoId ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      if (data.erros) {
        if (data.erros.nome) nomeError.textContent = data.erros.nome;
        if (data.erros.exercicios) exerciciosError.textContent = data.erros.exercicios;
        if (data.erros.usuarioId) alert(data.erros.usuarioId);
      } else {
        alert(data.erro || 'Não foi possível salvar o treino.');
      }
      return;
    }

    window.__closeTreinoModal?.();
    carregarTreinosAdmin(ALUNO_ATUAL_ID);
  } catch (error) {
    console.error('Erro ao salvar treino:', error);
    alert('Não foi possível salvar agora. Tente novamente em instantes.');
  }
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
    ALUNO_ATUAL_ID = null;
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

/* ============ VISÃO: PERSONAL TRAINERS (CRUD) ============ */
async function carregarPersonalAdmin() {
  const tbody = document.getElementById('personal-admin-tbody');
  const empty = document.getElementById('personal-admin-empty');
  const total = document.getElementById('total-personal');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/admin/personal-trainers', {
      credentials: 'include'
    });
    if (!response.ok) throw new Error('Falha ao buscar personal trainers');

    const trainers = await response.json();
    renderPersonalAdmin(trainers, tbody, empty, total);
  } catch (error) {
    console.error('Erro ao carregar personal trainers:', error);
    if (empty) {
      empty.hidden = false;
      empty.textContent = 'Não foi possível carregar os personal trainers agora. Tente novamente em instantes.';
    }
  }
}

function renderPersonalAdmin(trainers, tbody, empty, total) {
  if (total) {
    total.textContent = `${trainers.length} personal${trainers.length === 1 ? '' : 's'} cadastrado${trainers.length === 1 ? '' : 's'}`;
  }

  tbody.innerHTML = '';

  if (!trainers.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  trainers.forEach((t) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${t.nome}</td>
      <td>${t.foco}</td>
      <td>${t.anosExperiencia} anos</td>
      <td>${t.login || '—'}</td>
      <td>${t.temAcessoConfigurado ? '<span class="badge badge-active">Configurado</span>' : '<span class="badge badge-inactive">Não configurado</span>'}</td>
      <td>${t.ativo ? '<span class="badge badge-active">Ativo</span>' : '<span class="badge badge-inactive">Inativo</span>'}</td>
      <td class="treino-admin-actions">
        <button class="btn btn-outline" data-editar-personal="${t.id}" type="button">Editar</button>
        ${t.ativo ? `<button class="btn btn-outline" data-desativar-personal="${t.id}" type="button">Desativar</button>` : ''}
      </td>
    `;

    tr.querySelector('[data-editar-personal]').addEventListener('click', () => abrirModalPersonal(t));
    const desativarBtn = tr.querySelector('[data-desativar-personal]');
    if (desativarBtn) {
      desativarBtn.addEventListener('click', () => desativarPersonal(t.id, t.nome));
    }

    tbody.appendChild(tr);
  });
}

async function desativarPersonal(trainerId, nome) {
  if (!confirm(`Desativar "${nome}"? Ele deixa de aparecer no site e perde acesso ao painel, mas o histórico de mensagens é mantido.`)) return;

  try {
    const response = await fetch(`http://127.0.0.1:5000/api/admin/personal-trainers/${trainerId}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      alert(data.erro || 'Não foi possível desativar o personal trainer.');
      return;
    }

    carregarPersonalAdmin();
  } catch (error) {
    console.error('Erro ao desativar personal trainer:', error);
    alert('Não foi possível desativar agora. Tente novamente em instantes.');
  }
}

/* ---- Modal de criar/editar personal trainer ---- */
function initPersonalModal() {
  const modal = document.getElementById('personal-admin-modal');
  const closeBtn = document.getElementById('personal-admin-modal-close');
  const openBtn = document.getElementById('novo-personal-btn');
  const form = document.getElementById('personal-admin-form');

  if (!modal || !form) return;

  const closeModal = () => {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  openBtn?.addEventListener('click', () => abrirModalPersonal(null));
  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await salvarPersonal();
  });

  window.__closePersonalAdminModal = closeModal;
}

function abrirModalPersonal(trainer) {
  const modal = document.getElementById('personal-admin-modal');
  const title = document.getElementById('personal-admin-modal-title');
  const idInput = document.getElementById('personal-admin-id');
  const nomeInput = document.getElementById('personal-admin-nome');
  const focoInput = document.getElementById('personal-admin-foco');
  const experienciaInput = document.getElementById('personal-admin-experiencia');
  const ativoRow = document.getElementById('personal-admin-ativo-row');
  const ativoInput = document.getElementById('personal-admin-ativo');
  const loginInput = document.getElementById('personal-admin-login');
  const emailInput = document.getElementById('personal-admin-email');
  const senhaInput = document.getElementById('personal-admin-senha');
  const senhaLabel = document.getElementById('personal-admin-senha-label');

  // Limpa erros de uma abertura anterior do modal.
  ['nome', 'foco', 'experiencia', 'login', 'senha'].forEach((campo) => {
    const el = document.getElementById(`personal-admin-${campo}-error`);
    if (el) el.textContent = '';
  });

  if (trainer) {
    title.textContent = `Editar personal — ${trainer.nome}`;
    idInput.value = trainer.id;
    nomeInput.value = trainer.nome;
    focoInput.value = trainer.foco;
    experienciaInput.value = trainer.anosExperiencia;
    ativoRow.hidden = false;
    ativoInput.checked = trainer.ativo;
    loginInput.value = trainer.login || '';
    emailInput.value = trainer.email || '';
    senhaInput.value = '';
    senhaLabel.textContent = trainer.temAcessoConfigurado
      ? 'Nova senha (deixe em branco pra manter a atual)'
      : 'Senha';
  } else {
    title.textContent = 'Novo personal trainer';
    idInput.value = '';
    nomeInput.value = '';
    focoInput.value = '';
    experienciaInput.value = '';
    ativoRow.hidden = true;
    ativoInput.checked = true;
    loginInput.value = '';
    emailInput.value = '';
    senhaInput.value = '';
    senhaLabel.textContent = 'Senha';
  }

  modal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}

async function salvarPersonal() {
  const idInput = document.getElementById('personal-admin-id');
  const nomeInput = document.getElementById('personal-admin-nome');
  const focoInput = document.getElementById('personal-admin-foco');
  const experienciaInput = document.getElementById('personal-admin-experiencia');
  const ativoRow = document.getElementById('personal-admin-ativo-row');
  const ativoInput = document.getElementById('personal-admin-ativo');
  const loginInput = document.getElementById('personal-admin-login');
  const emailInput = document.getElementById('personal-admin-email');
  const senhaInput = document.getElementById('personal-admin-senha');

  ['nome', 'foco', 'experiencia', 'login', 'senha'].forEach((campo) => {
    const el = document.getElementById(`personal-admin-${campo}-error`);
    if (el) el.textContent = '';
  });

  const trainerId = idInput.value;

  const payload = {
    nome: nomeInput.value.trim(),
    foco: focoInput.value.trim(),
    anosExperiencia: experienciaInput.value,
    login: loginInput.value.trim(),
    email: emailInput.value.trim(),
  };

  // Só manda 'senha' se o campo foi preenchido — em branco na edição
  // significa "manter a senha atual" (tratado assim no back-end).
  if (senhaInput.value) {
    payload.senha = senhaInput.value;
  }

  if (trainerId && !ativoRow.hidden) {
    payload.ativo = ativoInput.checked;
  }

  try {
    const url = trainerId
      ? `http://127.0.0.1:5000/api/admin/personal-trainers/${trainerId}`
      : 'http://127.0.0.1:5000/api/admin/personal-trainers';
    const method = trainerId ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      if (data.erros) {
        Object.entries(data.erros).forEach(([campo, mensagem]) => {
          const chave = campo === 'anosExperiencia' ? 'experiencia' : campo;
          const el = document.getElementById(`personal-admin-${chave}-error`);
          if (el) {
            el.textContent = mensagem;
          } else {
            alert(mensagem);
          }
        });
      } else {
        alert(data.erro || 'Não foi possível salvar o personal trainer.');
      }
      return;
    }

    window.__closePersonalAdminModal?.();
    carregarPersonalAdmin();
  } catch (error) {
    console.error('Erro ao salvar personal trainer:', error);
    alert('Não foi possível salvar agora. Tente novamente em instantes.');
  }
}