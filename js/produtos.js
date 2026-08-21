

const CATEGORIAS = {
  alimentacao: '🍎 Alimentação',
  suplementos: '💊 Suplementos',
  equipamentos: '🏋️ Equipamentos'
};

document.addEventListener('DOMContentLoaded', () => {
  carregarProdutos();
});

async function carregarProdutos() {
  const emptyMsg = document.getElementById('products-empty');

  try {
    const response = await fetch('/api/produtos');
    if (!response.ok) throw new Error('Falha ao buscar produtos');

    const produtos = await response.json();
    renderProdutos(produtos, emptyMsg);
    initProductFilters();
    applyFilter('todos', document.querySelectorAll('[data-category-block]'), emptyMsg);
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
    if (emptyMsg) {
      emptyMsg.hidden = false;
      emptyMsg.textContent = 'Não foi possível carregar os produtos agora. Tente novamente em instantes.';
    }
  }
}

function renderProdutos(produtos, emptyMsg) {
  const porCategoria = produtos.reduce((acc, produto) => {
    (acc[produto.categoria] ||= []).push(produto);
    return acc;
  }, {});

  Object.entries(CATEGORIAS).forEach(([categoria, titulo]) => {
    const itens = porCategoria[categoria] || [];
    if (!itens.length) return;

    const block = document.createElement('div');
    block.className = 'category-block';
    block.id = categoria;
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
    emptyMsg?.before(block);
  });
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
      <button class="btn btn-primary btn-block" data-produto-id="${produto.id}">Comprar</button>
    </div>
  `;

  article.querySelector('button').addEventListener('click', () => comprarProduto(produto.id));

  return article;
}

async function comprarProduto(produtoId) {
  try {
    const response = await fetch('/api/produtos/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ produtoId, quantidade: 1 })
    });

    if (response.status === 401) {
      alert('Você precisa fazer login para comprar produtos.');
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      alert(data.erro || 'Não foi possível concluir o pedido.');
      return;
    }

    alert('Pedido registrado com sucesso!');
  } catch (error) {
    console.error('Erro ao registrar pedido:', error);
    alert('Não foi possível concluir o pedido agora. Tente novamente em instantes.');
  }
}

function initProductFilters() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  const categoryBlocks = document.querySelectorAll('[data-category-block]');
  const emptyMsg = document.getElementById('products-empty');

  if (!filterButtons.length || !categoryBlocks.length) return;

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');

      const categoria = btn.dataset.filter;
      applyFilter(categoria, document.querySelectorAll('[data-category-block]'), emptyMsg);
    });
  });
}

function applyFilter(categoria, categoryBlocks, emptyMsg) {
  let anyVisible = false;

  categoryBlocks.forEach((block) => {
    const matches = categoria === 'todos' || block.dataset.categoryBlock === categoria;
    block.classList.toggle('is-hidden', !matches);
    if (matches) anyVisible = true;
  });

  if (emptyMsg) emptyMsg.hidden = anyVisible;
}