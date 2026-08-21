// ============================================
// ACADEMIAFIT — dashboard.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  carregarDashboard();
  initEvolucaoForm();
  initLogout();
});

async function carregarDashboard() {
  const loadingState = document.getElementById('loading-state');
  const content = document.getElementById('dashboard-content');
  const unauthorized = document.getElementById('unauthorized-state');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/dashboard', {
  credentials: 'include'
});

    if (response.status === 401) {
      loadingState.hidden = true;
      unauthorized.hidden = false;
      return;
    }

    if (!response.ok) throw new Error('Falha ao buscar dashboard');

    const data = await response.json();
    renderDashboard(data);

    loadingState.hidden = true;
    content.hidden = false;
  } catch (error) {
    console.error('Erro ao carregar dashboard:', error);
    loadingState.textContent = 'Não foi possível carregar sua área agora. Tente novamente em instantes.';
  }
}

function renderDashboard(data) {
  document.getElementById('aluno-nome').textContent = data.conta.nome;
  document.getElementById('aluno-meta').textContent = data.conta.email;
  document.getElementById('stat-plano').textContent = formatarPlano(data.conta.plano);
  document.getElementById('stat-unidade').textContent = data.conta.unidade || '—';

  const ultimoPeso = data.evolucaoFisica.length
    ? `${data.evolucaoFisica[data.evolucaoFisica.length - 1].pesoKg} kg`
    : '—';
  document.getElementById('stat-peso').textContent = ultimoPeso;

  renderTreinos(data.treinos);
  renderEvolucao(data.evolucaoFisica);
}

function formatarPlano(slug) {
  const nomes = { premium: 'Premium', black: 'Black', pro: 'Pro' };
  return nomes[slug] || '—';
}

function renderTreinos(treinos) {
  const container = document.getElementById('treinos-list');
  container.innerHTML = '';

  if (!treinos.length) {
    container.innerHTML = '<p class="empty-state">Nenhum treino cadastrado ainda. Fale com seu personal ou com a recepção.</p>';
    return;
  }

  treinos.forEach((treino) => {
    const card = document.createElement('div');
    card.className = 'workout-card';

    const exerciciosHtml = treino.exercicios.length
      ? treino.exercicios.map((ex) => `
          <div class="exercise-row">
            <span class="exercise-name">${ex.nome}</span>
            <span class="exercise-detail">${ex.series}x${ex.repeticoes}${ex.cargaKg ? ` — ${ex.cargaKg}kg` : ''}</span>
          </div>
        `).join('')
      : '<p class="empty-state">Sem exercícios cadastrados nesta ficha.</p>';

    card.innerHTML = `
      <p class="workout-name">${treino.nome}</p>
      <p class="workout-objective">${treino.objetivo || ''}</p>
      ${exerciciosHtml}
    `;
    container.appendChild(card);
  });
}

function renderEvolucao(registros) {
  const tbody = document.getElementById('evolucao-tbody');
  const table = document.getElementById('evolucao-table');
  const empty = document.getElementById('evolucao-empty');

  tbody.innerHTML = '';

  if (!registros.length) {
    table.hidden = true;
    empty.hidden = false;
    return;
  }

  table.hidden = false;
  empty.hidden = true;

  // Mais recentes primeiro
  [...registros].reverse().forEach((r) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${formatarData(r.data)}</td>
      <td>${r.pesoKg}</td>
      <td>${r.percentualGordura ?? '—'}</td>
      <td>${r.medidaCinturaCm ?? '—'}</td>
    `;
    tbody.appendChild(tr);
  });
}

function formatarData(isoDate) {
  const [ano, mes, dia] = isoDate.split('-');
  return `${dia}/${mes}/${ano}`;
}

/* ============ REGISTRAR EVOLUÇÃO ============ */
function initEvolucaoForm() {
  const form = document.getElementById('evolucao-form');
  const errorEl = document.getElementById('evolucao-error');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';

    const payload = {
      pesoKg: document.getElementById('peso').value,
      percentualGordura: document.getElementById('gordura').value || null,
      medidaCinturaCm: document.getElementById('cintura').value || null,
    };

    try {
      const response = await fetch('http://127.0.0.1:5000/api/evolucao-fisica', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        errorEl.textContent = data.erro || (data.erros && Object.values(data.erros)[0]) || 'Erro ao registrar.';
        return;
      }

      form.reset();
      carregarDashboard();
    } catch (error) {
      console.error('Erro ao registrar evolução:', error);
      errorEl.textContent = 'Não foi possível registrar agora. Tente novamente.';
    }
  });
}

/* ============ LOGOUT ============ */
function initLogout() {
  const btn = document.getElementById('logout-btn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    try {
      await fetch('http://127.0.0.1:5000/api/auth/logout', {
  method: 'POST',
  credentials: 'include'
});
    } catch (error) {
      console.error('Erro ao sair:', error);
    }
    window.location.href = '/html/login.html';
  });
}