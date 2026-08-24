// ============================================
// ACADEMIAFIT — dashboard.js
// ============================================

// Dados da conta do aluno logado, preenchidos por renderDashboard().
// Usado pela aba de Nutrição (checar plano) e pra pré-preencher o
// formulário de contato com personal trainer.
let CONTA_ATUAL = null;

// Evita recarregar a mesma aba (produtos/personal) toda vez que o
// aluno clica nela de novo.
const ABAS_CARREGADAS = {
  produtos: false,
  personal: false,
};

const CATEGORIAS_PRODUTO = {
  alimentacao: '🍎 Alimentação',
  suplementos: '💊 Suplementos',
  equipamentos: '🏋️ Equipamentos'
};

document.addEventListener('DOMContentLoaded', () => {
  carregarDashboard();
  carregarImc();
  initEvolucaoForm();
  initAlturaForm();
  initLogout();
  initDashboardTabs();
  initPersonalModal();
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
  CONTA_ATUAL = data.conta;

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

  // A conta só fica disponível depois desta chamada, então a aba de
  // nutrição (que depende do plano) é atualizada aqui também — caso
  // o aluno já tenha clicado nela antes desse fetch terminar.
  atualizarAbaNutricao();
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

function formatarDataHora(isoDateTime) {
  const d = new Date(isoDateTime);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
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
      carregarImc(); // um novo peso muda o IMC também
    } catch (error) {
      console.error('Erro ao registrar evolução:', error);
      errorEl.textContent = 'Não foi possível registrar agora. Tente novamente.';
    }
  });
}

/* ============ CALCULADORA / HISTÓRICO DE IMC ============ */
async function carregarImc() {
  const placeholder = document.getElementById('imc-placeholder');
  const content = document.getElementById('imc-content');
  const valueEl = document.getElementById('imc-value');
  const classificationEl = document.getElementById('imc-classification');
  const markerEl = document.getElementById('imc-marker');
  const alturaInput = document.getElementById('altura-cm');
  const statImc = document.getElementById('stat-imc');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/dashboard/imc', {
      credentials: 'include'
    });

    if (!response.ok) return; // 401 já é tratado pela carregarDashboard()

    const data = await response.json();

    if (data.alturaCm && alturaInput) {
      alturaInput.value = data.alturaCm;
    }

    if (!data.atual) {
      placeholder.hidden = false;
      content.hidden = true;
      if (statImc) statImc.textContent = '—';
      renderImcHistorico([]);
      return;
    }

    const { imc, classificacao } = data.atual;

    valueEl.textContent = imc.toFixed(1);
    classificationEl.textContent = classificacao;
    markerEl.style.left = `${imcParaPosicaoNaBarra(imc)}%`;

    placeholder.hidden = true;
    content.hidden = false;

    if (statImc) statImc.textContent = imc.toFixed(1);

    renderImcHistorico(data.historico || []);
  } catch (error) {
    console.error('Erro ao carregar IMC:', error);
  }
}

function imcParaPosicaoNaBarra(imc) {
  // Mesmo mapeamento usado em nutricao.js: intervalo de 12 a 40 de IMC.
  const MIN_IMC = 12;
  const MAX_IMC = 40;
  const clamped = Math.min(Math.max(imc, MIN_IMC), MAX_IMC);
  return ((clamped - MIN_IMC) / (MAX_IMC - MIN_IMC)) * 100;
}

function renderImcHistorico(historico) {
  const table = document.getElementById('imc-table');
  const tbody = document.getElementById('imc-tbody');
  const empty = document.getElementById('imc-empty');

  tbody.innerHTML = '';

  if (!historico.length) {
    table.hidden = true;
    empty.hidden = false;
    return;
  }

  table.hidden = false;
  empty.hidden = true;

  // Mais recentes primeiro
  [...historico].reverse().forEach((h) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${formatarData(h.data)}</td>
      <td>${h.pesoKg}</td>
      <td>${h.imc.toFixed(1)}</td>
      <td>${h.classificacao}</td>
    `;
    tbody.appendChild(tr);
  });
}

function initAlturaForm() {
  const form = document.getElementById('altura-form');
  const errorEl = document.getElementById('altura-error');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';

    const alturaCm = document.getElementById('altura-cm').value;

    try {
      const response = await fetch('http://127.0.0.1:5000/api/usuario/altura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ alturaCm })
      });

      const data = await response.json();

      if (!response.ok) {
        errorEl.textContent = data.erro || 'Não foi possível salvar sua altura.';
        return;
      }

      carregarImc();
    } catch (error) {
      console.error('Erro ao salvar altura:', error);
      errorEl.textContent = 'Não foi possível salvar agora. Tente novamente.';
    }
  });
}

/* ============ ABAS DO DASHBOARD ============ */
function initDashboardTabs() {
  const tabsNav = document.getElementById('dashboard-tabs');
  if (!tabsNav) return;

  const tabButtons = Array.from(tabsNav.querySelectorAll('[data-tab]'));
  const panels = Array.from(document.querySelectorAll('[data-tab-panel]'));

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const alvo = btn.dataset.tab;

      tabButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.tabPanel === alvo));

      carregarConteudoDaAba(alvo);
    });
  });
}

function carregarConteudoDaAba(aba) {
  if (aba === 'produtos' && !ABAS_CARREGADAS.produtos) {
    ABAS_CARREGADAS.produtos = true;
    carregarProdutos();
    carregarMeusPedidos();
    initFiltroProdutos();
  }

  if (aba === 'personal' && !ABAS_CARREGADAS.personal) {
    ABAS_CARREGADAS.personal = true;
    carregarPersonalTrainers();
    carregarMeusContatosPersonal();
  }

  if (aba === 'nutricao') {
    atualizarAbaNutricao();
  }
}

/* ============ ABA: PRODUTOS ============ */
async function carregarProdutos() {
  const container = document.getElementById('produtos-categorias');
  const emptyMsg = document.getElementById('produtos-empty');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/produtos', { credentials: 'include' });
    if (!response.ok) throw new Error('Falha ao buscar produtos');

    const produtos = await response.json();
    renderProdutosPorCategoria(produtos, container, emptyMsg);
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
    if (emptyMsg) {
      emptyMsg.hidden = false;
      emptyMsg.textContent = 'Não foi possível carregar os produtos agora. Tente novamente em instantes.';
    }
  }
}

function renderProdutosPorCategoria(produtos, container, emptyMsg) {
  container.innerHTML = '';

  const porCategoria = produtos.reduce((acc, produto) => {
    (acc[produto.categoria] ||= []).push(produto);
    return acc;
  }, {});

  Object.entries(CATEGORIAS_PRODUTO).forEach(([categoria, titulo]) => {
    const itens = porCategoria[categoria] || [];
    if (!itens.length) return;

    const block = document.createElement('div');
    block.className = 'category-block';
    block.dataset.categoryBlock = categoria;

    const heading = document.createElement('h2');
    heading.className = 'category-title';
    heading.textContent = titulo;
    block.appendChild(heading);

    const grid = document.createElement('div');
    grid.className = 'products-grid';

    itens.forEach((produto) => {
      grid.appendChild(criarProductCard(produto, titulo));
    });

    block.appendChild(grid);
    container.appendChild(block);
  });

  if (emptyMsg) emptyMsg.hidden = produtos.length > 0;
}

function criarProductCard(produto, tituloCategoria) {
  const article = document.createElement('article');
  article.className = 'product-card';
  article.dataset.category = produto.categoria;

  const nomeCategoria = tituloCategoria.replace(/^\S+\s/, '');

  article.innerHTML = `
    <div class="product-image">${produto.emoji ?? ''}</div>
    <div class="product-info">
      <p class="product-category">${nomeCategoria}</p>
      <h3 class="product-name">${produto.nome}</h3>
      <p class="product-description">${produto.descricao ?? ''}</p>
      <p class="product-price">R$ ${produto.preco.toFixed(2).replace('.', ',')}</p>
      <button class="btn btn-primary btn-block" type="button">Comprar</button>
    </div>
  `;

  article.querySelector('button').addEventListener('click', () => comprarProduto(produto.id));

  return article;
}

async function comprarProduto(produtoId) {
  try {
    const response = await fetch('http://127.0.0.1:5000/api/produtos/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ produtoId, quantidade: 1 })
    });

    if (response.status === 401) {
      alert('Sua sessão expirou. Faça login novamente para comprar.');
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      alert(data.erro || 'Não foi possível concluir o pedido.');
      return;
    }

    alert('Pedido registrado com sucesso!');
    carregarMeusPedidos();
  } catch (error) {
    console.error('Erro ao registrar pedido:', error);
    alert('Não foi possível concluir o pedido agora. Tente novamente em instantes.');
  }
}

function initFiltroProdutos() {
  const filterBar = document.getElementById('produtos-filter-bar');
  const emptyMsg = document.getElementById('produtos-empty');
  if (!filterBar) return;

  filterBar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBar.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      aplicarFiltroProdutos(btn.dataset.filter, emptyMsg);
    });
  });
}

function aplicarFiltroProdutos(categoria, emptyMsg) {
  const blocks = document.querySelectorAll('#produtos-categorias [data-category-block]');
  let algumVisivel = false;

  blocks.forEach((block) => {
    const combina = categoria === 'todos' || block.dataset.categoryBlock === categoria;
    block.hidden = !combina;
    if (combina) algumVisivel = true;
  });

  if (emptyMsg) emptyMsg.hidden = algumVisivel;
}

async function carregarMeusPedidos() {
  const table = document.getElementById('pedidos-table');
  const tbody = document.getElementById('pedidos-tbody');
  const empty = document.getElementById('pedidos-empty');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/meus-pedidos', { credentials: 'include' });
    if (!response.ok) throw new Error('Falha ao buscar pedidos');

    const pedidos = await response.json();
    tbody.innerHTML = '';

    if (!pedidos.length) {
      table.hidden = true;
      empty.hidden = false;
      return;
    }

    table.hidden = false;
    empty.hidden = true;

    pedidos.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.emoji ?? ''} ${p.produto}</td>
        <td>${p.quantidade}</td>
        <td>R$ ${p.precoUnitario.toFixed(2).replace('.', ',')}</td>
        <td>R$ ${p.total.toFixed(2).replace('.', ',')}</td>
        <td>${formatarStatusPedido(p.status)}</td>
        <td>${p.criadoEm ? formatarDataHora(p.criadoEm) : '—'}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    console.error('Erro ao carregar meus pedidos:', error);
  }
}

/* ============ ABA: PERSONAL TRAINER ============ */
async function carregarPersonalTrainers() {
  const grid = document.getElementById('personal-grid');
  const empty = document.getElementById('personal-empty');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/personal-trainers', { credentials: 'include' });
    if (!response.ok) throw new Error('Falha ao buscar personal trainers');

    const trainers = await response.json();
    grid.innerHTML = '';

    if (!trainers.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    trainers.forEach((t) => {
      grid.appendChild(criarPersonalCard(t));
    });
  } catch (error) {
    console.error('Erro ao carregar personal trainers:', error);
    empty.hidden = false;
    empty.textContent = 'Não foi possível carregar os personal trainers agora. Tente novamente em instantes.';
  }
}

function criarPersonalCard(trainer) {
  const article = document.createElement('article');
  article.className = 'personal-card';

  article.innerHTML = `
    <div class="personal-header">
      <span class="personal-avatar">🏋️</span>
      <h3 class="personal-name">${trainer.nome}</h3>
      <p class="personal-specialty">${trainer.foco}</p>
    </div>
    <div class="personal-body">
      <p class="personal-info"><strong>Experiência:</strong> ${trainer.anosExperiencia} anos</p>
      <p class="personal-rating"><span class="stars">${gerarEstrelas(trainer.avaliacaoMedia)}</span><span>(${trainer.totalAvaliacoes} avaliações)</span></p>
      <button class="btn btn-primary btn-block" type="button">Entrar em contato</button>
    </div>
  `;

  article.querySelector('button').addEventListener('click', () => abrirModalPersonal(trainer.nome));

  return article;
}

function gerarEstrelas(media) {
  const cheias = Math.round(media);
  return '★'.repeat(cheias) + '☆'.repeat(Math.max(0, 5 - cheias));
}

async function carregarMeusContatosPersonal() {
  const table = document.getElementById('contatos-personal-table');
  const tbody = document.getElementById('contatos-personal-tbody');
  const empty = document.getElementById('contatos-personal-empty');

  try {
    const response = await fetch('http://127.0.0.1:5000/api/meus-contatos-personal', { credentials: 'include' });
    if (!response.ok) throw new Error('Falha ao buscar contatos');

    const contatos = await response.json();
    tbody.innerHTML = '';

    if (!contatos.length) {
      table.hidden = true;
      empty.hidden = false;
      return;
    }

    table.hidden = false;
    empty.hidden = true;

    contatos.forEach((c) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${c.personalTrainer}</td>
        <td>${formatarObjetivo(c.objetivo)}</td>
        <td>${c.mensagem}</td>
        <td>${c.criadoEm ? formatarDataHora(c.criadoEm) : '—'}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    console.error('Erro ao carregar meus contatos com personal:', error);
  }
}

/* ============ MODAL DE CONTATO COM PERSONAL ============ */
function initPersonalModal() {
  const modal = document.getElementById('personal-contact-modal');
  const closeBtn = document.getElementById('personal-modal-close');
  const personalNameInput = document.getElementById('personal-personalName');
  const personalLabel = document.getElementById('personal-modal-label');
  const form = document.getElementById('personal-contact-form');
  const successBox = document.getElementById('personal-modal-success');
  const successText = document.getElementById('personal-modal-success-text');

  if (!modal || !form) return;

  const closeModal = () => {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nome = document.getElementById('personal-name').value.trim();
    const email = document.getElementById('personal-email').value.trim();
    const personalName = personalNameInput.value;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/api/contato-personal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });

      if (!response.ok) throw new Error('Falha ao enviar mensagem');

      successText.textContent = `Obrigado, ${nome}! Sua mensagem foi enviada para ${personalName}. Vamos te responder pelo e-mail ${email}.`;
      carregarMeusContatosPersonal();
    } catch (error) {
      console.error('Erro ao enviar contato com personal:', error);
      successText.textContent = `Obrigado, ${nome}! Não conseguimos confirmar o envio agora, mas pode tentar novamente em instantes.`;
    }

    form.hidden = true;
    successBox.hidden = false;
  });

  // Exposto globalmente pra ser chamado a partir dos cards de personal.
  window.__closePersonalModal = closeModal;
}

function abrirModalPersonal(personalName) {
  const modal = document.getElementById('personal-contact-modal');
  const personalNameInput = document.getElementById('personal-personalName');
  const personalLabel = document.getElementById('personal-modal-label');
  const form = document.getElementById('personal-contact-form');
  const successBox = document.getElementById('personal-modal-success');

  if (!modal) return;

  personalNameInput.value = personalName;
  personalLabel.textContent = `Você vai falar com ${personalName}.`;

  // Pré-preenche com os dados da conta logada, se disponíveis.
  if (CONTA_ATUAL) {
    const nomeInput = document.getElementById('personal-name');
    const emailInput = document.getElementById('personal-email');
    if (nomeInput && !nomeInput.value) nomeInput.value = CONTA_ATUAL.nome || '';
    if (emailInput && !emailInput.value) emailInput.value = CONTA_ATUAL.email || '';
  }

  form.reset();
  // reset() limpa o que acabamos de preencher; reaplica em seguida.
  personalNameInput.value = personalName;
  if (CONTA_ATUAL) {
    document.getElementById('personal-name').value = CONTA_ATUAL.nome || '';
    document.getElementById('personal-email').value = CONTA_ATUAL.email || '';
  }

  form.hidden = false;
  successBox.hidden = true;

  modal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}

/* ============ ABA: NUTRIÇÃO & BENEFÍCIOS ============ */
let CHAT_NUTRICAO_INICIALIZADO = false;

function atualizarAbaNutricao() {
  const lockedBox = document.getElementById('dash-nutri-locked');
  const chatBox = document.getElementById('dash-nutri-chat');
  if (!lockedBox || !chatBox || !CONTA_ATUAL) return;

  const isPro = CONTA_ATUAL.plano === 'pro';

  lockedBox.hidden = isPro;
  chatBox.hidden = !isPro;

  if (isPro && !CHAT_NUTRICAO_INICIALIZADO) {
    CHAT_NUTRICAO_INICIALIZADO = true;
    initChatNutricao();
  }
}

function initChatNutricao() {
  const chatForm = document.getElementById('dash-nutri-form');
  const chatInput = document.getElementById('dash-nutri-input');
  const messagesEl = document.getElementById('dash-nutri-messages');

  if (!chatForm || !chatInput || !messagesEl) return;

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    appendMensagemChat(messagesEl, text, 'sent');
    chatInput.value = '';

    try {
      const response = await fetch('http://127.0.0.1:5000/api/nutricao/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ mensagem: text })
      });

      if (!response.ok) throw new Error('Falha ao enviar mensagem');

      const data = await response.json();
      appendMensagemChat(messagesEl, data.resposta, 'received');
    } catch (error) {
      console.error('Erro ao enviar mensagem para o nutricionista:', error);
      appendMensagemChat(
        messagesEl,
        'Não conseguimos enviar sua mensagem agora. Tenta de novo em instantes.',
        'received'
      );
    }
  });
}

function appendMensagemChat(messagesEl, text, tipo) {
  const msg = document.createElement('div');
  msg.className = `nutri-msg nutri-msg-${tipo}`;
  msg.textContent = text;
  messagesEl.appendChild(msg);
  messagesEl.scrollTop = messagesEl.scrollHeight;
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