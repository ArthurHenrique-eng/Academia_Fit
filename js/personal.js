// ============================================
// ACADEMIAFIT — personal.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initPersonalModal();
});

function initPersonalModal() {
  const modal = document.getElementById('contact-modal');
  const closeBtn = document.getElementById('modal-close');
  const openTriggers = document.querySelectorAll('[data-open-modal]');
  const personalNameInput = document.getElementById('personal-name');
  const personalLabel = document.getElementById('modal-personal-label');
  const form = document.getElementById('contact-form');
  const successBox = document.getElementById('modal-success');
  const successText = document.getElementById('modal-success-text');

  if (!modal || !form) return;

  const openModal = (personalName) => {
    personalNameInput.value = personalName;
    personalLabel.textContent = `Você vai falar com ${personalName}.`;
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
    btn.addEventListener('click', () => openModal(btn.dataset.personal));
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

    const nome = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const personalName = personalNameInput.value;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    try {
      const response = await fetch('/api/contato-personal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });

      if (!response.ok) throw new Error('Falha ao enviar mensagem');

      successText.textContent = `Obrigado, ${nome}! Sua mensagem foi enviada para ${personalName}. Vamos te responder pelo e-mail ${email}.`;
    } catch (error) {
      console.error('Erro ao enviar contato com personal:', error);
      successText.textContent = `Obrigado, ${nome}! Não conseguimos confirmar o envio agora, mas pode tentar novamente em instantes.`;
    }

    form.hidden = true;
    successBox.hidden = false;

    form.reset();
  });
}