// ============================================
// ACADEMIAFIT — trabalhe-conosco.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initVagasFilters();
  initVagaModal();
});

/* ============ FILTRO DE VAGAS POR ÁREA ============ */
function initVagasFilters() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  const vagaCards = document.querySelectorAll('.vaga-card');
  const emptyMsg = document.getElementById('vagas-empty');

  if (!filterButtons.length || !vagaCards.length) return;

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      applyFilter(btn.dataset.filter, vagaCards, emptyMsg);
    });
  });
}

function applyFilter(area, vagaCards, emptyMsg) {
  let anyVisible = false;

  vagaCards.forEach((card) => {
    const matches = area === 'todos' || card.dataset.area === area;
    card.classList.toggle('is-hidden', !matches);
    if (matches) anyVisible = true;
  });

  if (emptyMsg) emptyMsg.hidden = anyVisible;
}

/* ============ MODAL DE CANDIDATURA ============ */
function initVagaModal() {
  const modal = document.getElementById('vaga-modal');
  const closeBtn = document.getElementById('modal-close');
  const openTriggers = document.querySelectorAll('[data-open-modal]');
  const vagaNomeInput = document.getElementById('vaga-nome');
  const vagaLabel = document.getElementById('modal-vaga-label');
  const form = document.getElementById('vaga-form');
  const successBox = document.getElementById('modal-success');
  const successText = document.getElementById('modal-success-text');

  if (!modal || !form) return;

  const openModal = (vagaNome) => {
    vagaNomeInput.value = vagaNome;
    vagaLabel.textContent = `Vaga: ${vagaNome}`;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    form.hidden = false;
    successBox.hidden = true;
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  openTriggers.forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.dataset.vaga));
  });

  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const nome = document.getElementById('nome').value.trim();
    const email = document.getElementById('email').value.trim();
    const vagaNome = vagaNomeInput.value;

    try {
      const response = await fetch('/api/vagas/candidaturas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });

      if (!response.ok) throw new Error('Falha ao enviar candidatura');

      successText.textContent = `Obrigado, ${nome}! Recebemos sua candidatura para "${vagaNome}". Vamos te responder pelo e-mail ${email}.`;
    } catch (error) {
      console.error('Erro ao enviar candidatura:', error);
      successText.textContent = `Obrigado, ${nome}! Não conseguimos confirmar o envio agora, mas pode tentar novamente em instantes.`;
    }

    form.hidden = true;
    successBox.hidden = false;
    form.reset();
  });
}