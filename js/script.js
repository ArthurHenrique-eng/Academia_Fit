/// ============================================
// ACADEMIAFIT — script.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initNavDropdown();
  initUnitsSearch();
  initAdminAccess();
});

/* ============ HEADER: sombra ao rolar ============ */
function initHeaderScroll() {
  const header = document.getElementById('header');
  if (!header) return;

  const onScroll = () => {
    if (window.scrollY > 12) {
      header.style.boxShadow = '0 8px 24px -12px rgba(0, 0, 0, 0.6)';
    } else {
      header.style.boxShadow = 'none';
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ============ DROPDOWN "MAIS" DO MENU ============ */
function initNavDropdown() {
  const trigger = document.getElementById('nav-dropdown-trigger');
  const menu = document.getElementById('nav-dropdown-menu');
  if (!trigger || !menu) return;

  const closeMenu = () => {
    trigger.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');
  };

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!isOpen));
    menu.classList.toggle('is-open', !isOpen);
  });

  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && e.target !== trigger) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
}

/* ============ DADOS DAS UNIDADES ============ */
// Dados fictícios de exemplo — substitua pelos endereços reais das suas unidades.
const UNITS = [
  {
    name: 'AcademiaFit Contagem Centro',
    city: 'Contagem',
    address: 'Av. João César de Oliveira, 1200 — Centro',
    hours: 'Seg a Sex 03h — 23h | Sáb 08h—18h',
    phone: '(31) 98969-5319'
  },
  {
    name: 'AcademiaFit Eldorado',
    city: 'Contagem',
    address: 'Av. Amazonas, 4550 — Eldorado',
    hours: 'Seg a Sex 03h — 23h | Sáb 08h—18h',
    phone: '(31) 98969-5319'
  },
  {
    name: 'AcademiaFit Ressaca',
    city: 'Contagem',
    address: 'Rua Além Paraíba, 320 — Ressaca',
    hours: 'Seg a Sex 06h—22h | Sáb 08h—16h',
    phone: '(31) 98969-5319'
  },
  {
    name: 'AcademiaFit Betim Centro',
    city: 'Betim',
    address: 'Av. Governador Valadares, 890 — Centro',
    hours: 'Seg a Sex 03h — 23h | Sáb 08h—18h',
    phone: '(31) 98969-5319'
  },
  {
    name: 'AcademiaFit BH Savassi',
    city: 'Belo Horizonte',
    address: 'Rua Pernambuco, 1100 — Savassi',
    hours: 'Seg a Sex 03h — 23h | Sáb 08h—18h',
    phone: '(31) 98969-5319'
  },
  {
    name: 'AcademiaFit BH Pampulha',
    city: 'Belo Horizonte',
    address: 'Av. Otacílio Negrão de Lima, 3000 — Pampulha',
    hours: 'Seg a Sex 03h — 23h | Sáb 08h—18h',
    phone: '(31) 98969-5319'
  }
];

/* ============ BUSCA DE UNIDADES ============ */
function initUnitsSearch() {
  const input = document.getElementById('unit-search-input');
  const btn = document.getElementById('unit-search-btn');
  const grid = document.getElementById('units-grid');
  const emptyMsg = document.getElementById('units-empty');

  if (!input || !btn || !grid) return;

  renderUnits(UNITS, grid, emptyMsg);

  const runSearch = () => {
    const term = input.value.trim().toLowerCase();
    const filtered = term
      ? UNITS.filter((u) =>
          u.city.toLowerCase().includes(term) ||
          u.name.toLowerCase().includes(term) ||
          u.address.toLowerCase().includes(term)
        )
      : UNITS;

    renderUnits(filtered, grid, emptyMsg);
  };

  btn.addEventListener('click', runSearch);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runSearch();
  });
}

function renderUnits(list, grid, emptyMsg) {
  grid.innerHTML = '';

  if (list.length === 0) {
    if (emptyMsg) emptyMsg.hidden = false;
    return;
  }
  if (emptyMsg) emptyMsg.hidden = true;

  list.forEach((unit) => {
    const card = document.createElement('article');
    card.className = 'unit-card';
    card.innerHTML = `
      <h3>${escapeHtml(unit.name)}</h3>
      <p class="unit-card-city">${escapeHtml(unit.city)}</p>
      <p class="unit-card-row"><span class="unit-card-row-icon">📍</span>${escapeHtml(unit.address)}</p>
      <p class="unit-card-row"><span class="unit-card-row-icon">🕒</span>${escapeHtml(unit.hours)}</p>
      <p class="unit-card-row"><span class="unit-card-row-icon">📞</span>${escapeHtml(unit.phone)}</p>
    `;
    grid.appendChild(card);
  });
}

/* ============ HELPER: escapar HTML ============ */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ============ ACESSO ADMINISTRATIVO ============ */
function initAdminAccess() {
  const logo = document.getElementById('admin-access');

  if (!logo) return;

  let clicks = 0;
  let timer;

  logo.addEventListener('click', (event) => {
    event.preventDefault();

    clicks++;

    clearTimeout(timer);

    timer = setTimeout(() => {
      clicks = 0;
    }, 1500);

    if (clicks >= 5) {
      window.location.href = '/html/admin-login.html';
    }
  });
}