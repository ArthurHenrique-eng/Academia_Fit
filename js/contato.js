// ============================================
// ACADEMIAFIT — contato.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initContatoForm();
  initFaqAccordion();
});

/* ============ FORMULÁRIO DE CONTATO ============ */
function initContatoForm() {
  const form = document.getElementById('contato-form');
  const successBox = document.getElementById('contato-success');
  const successText = document.getElementById('contato-success-text');

  if (!form || !successBox) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fields = [
      { el: document.getElementById('nome'), errorKey: 'nome', message: 'Preenche seu nome pra continuar.' },
      { el: document.getElementById('email'), errorKey: 'email', message: 'Digita um e-mail válido.' },
      { el: document.getElementById('assunto'), errorKey: 'assunto', message: 'Escolhe um assunto.' },
      { el: document.getElementById('mensagem'), errorKey: 'mensagem', message: 'Escreve sua mensagem.' }
    ];

    let isValid = true;

    fields.forEach(({ el, errorKey, message }) => {
      clearError(errorKey);
      if (!el.value.trim()) {
        showError(errorKey, message);
        isValid = false;
      }
    });

    const emailEl = document.getElementById('email');
    if (emailEl.value && !emailEl.validity.valid) {
      showError('email', 'Digita um e-mail válido.');
      isValid = false;
    }

    if (!isValid) return;

    const nome = document.getElementById('nome').value.trim();

    try {
      const response = await fetch('/api/contato', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });

      if (!response.ok) throw new Error('Falha ao enviar mensagem');

      successText.textContent = `Obrigado, ${nome}! Recebemos sua mensagem e vamos te responder em breve.`;
    } catch (error) {
      console.error('Erro ao enviar formulário de contato:', error);
      successText.textContent = `Obrigado, ${nome}! Não conseguimos confirmar o envio agora, mas pode tentar novamente em instantes.`;
    }

    form.hidden = true;
    successBox.hidden = false;
    successBox.classList.add('is-visible');
    successBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.reset();
  });

  function showError(key, message) {
    const errorEl = document.querySelector(`[data-error-for="${key}"]`);
    if (errorEl) errorEl.textContent = message;
  }

  function clearError(key) {
    const errorEl = document.querySelector(`[data-error-for="${key}"]`);
    if (errorEl) errorEl.textContent = '';
  }
}

/* ============ FAQ EM ACORDEÃO ============ */
function initFaqAccordion() {
  const questions = document.querySelectorAll('.faq-question');
  if (!questions.length) return;

  questions.forEach((btn) => {
    const answer = btn.nextElementSibling;

    btn.addEventListener('click', () => {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';

      // Fecha os outros itens abertos (comportamento de acordeão único).
      questions.forEach((otherBtn) => {
        if (otherBtn !== btn) {
          otherBtn.setAttribute('aria-expanded', 'false');
          otherBtn.nextElementSibling.style.maxHeight = null;
        }
      });

      btn.setAttribute('aria-expanded', String(!isOpen));
      answer.style.maxHeight = isOpen ? null : `${answer.scrollHeight}px`;
    });
  });
}