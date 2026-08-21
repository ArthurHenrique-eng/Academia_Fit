// ============================================
// ACADEMIAFIT — nutricao.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initImcCalculator();
  initNutriChat();
});

function initImcCalculator() {
  const form = document.getElementById('imc-form');
  const placeholder = document.getElementById('imc-placeholder');
  const content = document.getElementById('imc-content');
  const valueEl = document.getElementById('imc-value');
  const classificationEl = document.getElementById('imc-classification');
  const markerEl = document.getElementById('imc-marker');

  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const pesoInput = document.getElementById('peso');
    const alturaInput = document.getElementById('altura');

    clearError(pesoInput);
    clearError(alturaInput);

    const peso = parseFloat(pesoInput.value);
    const alturaCm = parseFloat(alturaInput.value);

    let hasError = false;

    if (!peso || peso <= 0) {
      showError(pesoInput, 'Informe um peso válido.');
      hasError = true;
    }
    if (!alturaCm || alturaCm <= 0) {
      showError(alturaInput, 'Informe uma altura válida.');
      hasError = true;
    }
    if (hasError) return;

    const alturaM = alturaCm / 100;
    const imc = peso / (alturaM * alturaM);

    renderResult(imc);
  });

  function renderResult(imc) {
    const { label, position } = classifyImc(imc);

    valueEl.textContent = imc.toFixed(1);
    classificationEl.textContent = label;
    markerEl.style.left = `${position}%`;

    placeholder.hidden = true;
    content.hidden = false;
  }

  function classifyImc(imc) {
    // Faixas de referência: <18.5 abaixo do peso, 18.5–25 normal, 25–30 sobrepeso, >30 obesidade.
    // A posição na barra é mapeada num intervalo de 12 a 40 de IMC, limitado entre 0% e 100%.
    const MIN_IMC = 12;
    const MAX_IMC = 40;
    const clamped = Math.min(Math.max(imc, MIN_IMC), MAX_IMC);
    const position = ((clamped - MIN_IMC) / (MAX_IMC - MIN_IMC)) * 100;

    let label;
    if (imc < 18.5) label = 'Abaixo do peso';
    else if (imc < 25) label = 'Peso normal';
    else if (imc < 30) label = 'Sobrepeso';
    else label = 'Obesidade';

    return { label, position };
  }

  function showError(field, message) {
    const errorEl = document.querySelector(`[data-error-for="${field.id}"]`);
    if (errorEl) errorEl.textContent = message;
  }

  function clearError(field) {
    const errorEl = document.querySelector(`[data-error-for="${field.id}"]`);
    if (errorEl) errorEl.textContent = '';
  }
}

/* ============ CHAT COM NUTRICIONISTA (EXCLUSIVO PRO) ============ */
// A checagem de plano é feita no backend: o front-end só libera o chat
// visualmente depois que a API confirma o plano do usuário autenticado.
// A validação de verdade (impedir o envio de mensagens sem ser Pro) também
// deve ocorrer no servidor que recebe essas mensagens.
async function userHasProPlan() {
  try {
    const response = await fetch('/api/usuario/plano');
    if (!response.ok) return false;
    const data = await response.json();
    return data.plano === 'pro';
  } catch (error) {
    console.error('Erro ao verificar o plano do usuário:', error);
    return false;
  }
}

async function initNutriChat() {
  const lockedBox = document.getElementById('nutri-chat-locked');
  const chatBox = document.getElementById('nutri-chat');
  const chatForm = document.getElementById('nutri-chat-form');
  const chatInput = document.getElementById('nutri-chat-input');
  const messagesEl = document.getElementById('nutri-chat-messages');

  if (!lockedBox || !chatBox) return;

  const unlockChat = () => {
    lockedBox.hidden = true;
    chatBox.hidden = false;
  };

  const lockChat = () => {
    lockedBox.hidden = false;
    chatBox.hidden = true;
  };

  // Verifica o plano ao carregar a página.
  const isPro = await userHasProPlan();
  if (isPro) {
    unlockChat();
  } else {
    lockChat();
  }

  if (!chatForm || !chatInput || !messagesEl) return;

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage(text, 'sent');
    chatInput.value = '';

    try {
      const response = await fetch('/api/nutricao/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensagem: text })
      });

      if (!response.ok) throw new Error('Falha ao enviar mensagem');

      const data = await response.json();
      appendMessage(data.resposta, 'received');
    } catch (error) {
      console.error('Erro ao enviar mensagem para o nutricionista:', error);
      appendMessage(
        'Não conseguimos enviar sua mensagem agora. Tenta de novo em instantes.',
        'received'
      );
    }
  });

  function appendMessage(text, type) {
    const msg = document.createElement('div');
    msg.className = `nutri-msg nutri-msg-${type}`;
    msg.textContent = text;
    messagesEl.appendChild(msg);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
}