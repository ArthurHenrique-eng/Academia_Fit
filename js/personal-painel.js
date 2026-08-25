// ============================================
// ACADEMIAFIT — personal-painel.js
// ============================================

let TODAS_MENSAGENS = [];
let FILTRO_ATUAL = 'todas';

document.addEventListener('DOMContentLoaded', () => {
  carregarPainel();
  initFiltro();
  initLogout();
});

async function carregarPainel() {
  const loadingState = document.getElementById('loading-state');
  const content = document.getElementById('painel-content');
  const unauthorized = document.getElementById('unauthorized-state');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/personal/painel', {
      credentials: 'include'
    });

    if (response.status === 401) {
      loadingState.hidden = true;
      unauthorized.hidden = false;
      return;
    }

    if (!response.ok) throw new Error('Falha ao buscar painel');

    const data = await response.json();
    renderPainel(data);

    loadingState.hidden = true;
    content.hidden = false;
  } catch (error) {
    console.error('Erro ao carregar painel do personal:', error);
    loadingState.textContent = 'Não foi possível carregar seu painel agora. Tente novamente em instantes.';
  }
}

function renderPainel(data) {
  document.getElementById('personal-nome').textContent = data.conta.nome;
  document.getElementById('personal-meta').textContent = `${data.conta.foco} · ${data.conta.anosExperiencia} anos de experiência`;

  TODAS_MENSAGENS = data.mensagens;

  const pendentes = TODAS_MENSAGENS.filter((m) => !m.resposta).length;
  const respondidas = TODAS_MENSAGENS.length - pendentes;

  document.getElementById('stat-total-mensagens').textContent = TODAS_MENSAGENS.length;
  document.getElementById('stat-pendentes').textContent = pendentes;
  document.getElementById('stat-respondidas').textContent = respondidas;

  renderMensagens();
}

function initFiltro() {
  const filtroBar = document.getElementById('mensagens-filtro');
  if (!filtroBar) return;

  filtroBar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      filtroBar.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      FILTRO_ATUAL = btn.dataset.filtro;
      renderMensagens();
    });
  });
}

function renderMensagens() {
  const container = document.getElementById('mensagens-list');
  const empty = document.getElementById('mensagens-empty');

  const mensagensFiltradas = TODAS_MENSAGENS.filter((m) => {
    if (FILTRO_ATUAL === 'pendentes') return !m.resposta;
    if (FILTRO_ATUAL === 'respondidas') return !!m.resposta;
    return true;
  });

  container.innerHTML = '';

  if (!mensagensFiltradas.length) {
    empty.hidden = false;
    empty.textContent = TODAS_MENSAGENS.length
      ? 'Nenhuma mensagem nesse filtro.'
      : 'Nenhuma mensagem por aqui ainda.';
    return;
  }
  empty.hidden = true;

  mensagensFiltradas.forEach((m) => {
    container.appendChild(criarMensagemCard(m));
  });
}

function criarMensagemCard(mensagem) {
  const card = document.createElement('div');
  card.className = 'mensagem-personal-card';

  const statusBadge = mensagem.resposta
    ? '<span class="badge badge-active">Respondida</span>'
    : '<span class="badge badge-inactive">Aguardando resposta</span>';

  card.innerHTML = `
    <div class="mensagem-personal-head">
      <div>
        <p class="mensagem-personal-nome">${mensagem.nome} ${statusBadge}</p>
        <p class="mensagem-personal-meta">${mensagem.email} · ${mensagem.telefone} · ${formatarObjetivo(mensagem.objetivo)}</p>
      </div>
      <p class="mensagem-personal-data">${mensagem.criadoEm ? formatarDataHora(mensagem.criadoEm) : ''}</p>
    </div>

    <p class="mensagem-personal-texto">"${mensagem.mensagem}"</p>

    <div class="mensagem-personal-resposta" id="resposta-area-${mensagem.id}">
      ${mensagem.resposta ? renderRespostaExistente(mensagem) : renderFormularioResposta(mensagem.id)}
    </div>
  `;

  const form = card.querySelector(`#resposta-form-${mensagem.id}`);
  if (form) {
    form.addEventListener('submit', (e) => enviarResposta(e, mensagem.id));
  }

  return card;
}

function renderRespostaExistente(mensagem) {
  return `
    <div class="resposta-enviada">
      <p class="resposta-enviada-label">Sua resposta ${mensagem.respondidoEm ? `(${formatarDataHora(mensagem.respondidoEm)})` : ''}</p>
      <p>${mensagem.resposta}</p>
    </div>
  `;
}

function renderFormularioResposta(mensagemId) {
  return `
    <form id="resposta-form-${mensagemId}" class="resposta-form">
      <textarea class="resposta-textarea" id="resposta-input-${mensagemId}" rows="3" placeholder="Escreva sua resposta pro aluno..." required></textarea>
      <button type="submit" class="btn btn-primary btn-sm">Enviar resposta</button>
      <span class="form-error" id="resposta-error-${mensagemId}"></span>
    </form>
  `;
}

async function enviarResposta(e, mensagemId) {
  e.preventDefault();

  const input = document.getElementById(`resposta-input-${mensagemId}`);
  const errorEl = document.getElementById(`resposta-error-${mensagemId}`);
  const resposta = input.value.trim();

  errorEl.textContent = '';

  try {
    const response = await fetch(`http://127.0.0.1:5000/api/personal/mensagens/${mensagemId}/responder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ resposta })
    });

    const data = await response.json();

    if (!response.ok) {
      errorEl.textContent = data.erro || 'Não foi possível enviar a resposta.';
      return;
    }

    // Recarrega o painel inteiro pra manter contadores e filtro coerentes.
    carregarPainel();
  } catch (error) {
    console.error('Erro ao enviar resposta:', error);
    errorEl.textContent = 'Não foi possível enviar agora. Tente novamente em instantes.';
  }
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

function formatarDataHora(isoDateTime) {
  const d = new Date(isoDateTime);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/* ============ LOGOUT ============ */
function initLogout() {
  const btn = document.getElementById('logout-btn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    try {
      await fetch('http://127.0.0.1:5000/api/personal/logout', {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Erro ao sair:', error);
    }
    window.location.href = '/html/personal-login.html';
  });
}