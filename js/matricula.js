// ============================================
// ACADEMIAFIT — matricula.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initMasks();
  initStepper();
});

/* ============ MÁSCARAS DE INPUT ============ */
function initMasks() {
  const cpf = document.getElementById('cpf');
  const telefone = document.getElementById('telefone');

  if (cpf) {
    cpf.addEventListener('input', () => {
      let v = cpf.value.replace(/\D/g, '').slice(0, 11);
      v = v.replace(/(\d{3})(\d)/, '$1.$2');
      v = v.replace(/(\d{3})(\d)/, '$1.$2');
      v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
      cpf.value = v;
    });
  }

  if (telefone) {
    telefone.addEventListener('input', () => {
      let v = telefone.value.replace(/\D/g, '').slice(0, 11);
      v = v.replace(/(\d{2})(\d)/, '($1) $2');
      v = v.replace(/(\d{5})(\d)/, '$1-$2');
      telefone.value = v;
    });
  }
}

/* ============ NOMES AMIGÁVEIS ============ */
const UNIDADE_LABELS = {
  'contagem-centro': 'AcademiaFit Contagem Centro',
  'eldorado': 'AcademiaFit Eldorado',
  'ressaca': 'AcademiaFit Ressaca',
  'betim-centro': 'AcademiaFit Betim Centro',
  'bh-savassi': 'AcademiaFit BH Savassi',
  'bh-pampulha': 'AcademiaFit BH Pampulha'
};

const PLANO_LABELS = {
  'premium': 'Premium — R$69,99/mês',
  'black': 'Black — R$99,90/mês',
  'pro': 'Pro — R$149,50/mês'
};

/* ============ STEPPER: navegação entre etapas ============ */
function initStepper() {
  const form = document.getElementById('matricula-form');
  const stepperEl = document.getElementById('stepper');
  const successEl = document.getElementById('matricula-success');
  if (!form || !stepperEl) return;

  const panels = Array.from(form.querySelectorAll('.form-panel'));
  const steps = Array.from(stepperEl.querySelectorAll('.step'));

  let currentStep = 1;

  const goToStep = (target) => {
    panels.forEach((panel) => {
      panel.classList.toggle('is-active', Number(panel.dataset.panel) === target);
    });
    steps.forEach((step) => {
      const n = Number(step.dataset.step);
      step.classList.toggle('is-active', n === target);
      step.classList.toggle('is-done', n < target);
    });
    currentStep = target;

    if (target === 3) renderSummary();

    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Botões "Continuar"
  form.querySelectorAll('[data-next]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = btn.closest('.form-panel');
      if (!validatePanel(panel)) return;
      goToStep(Number(btn.dataset.next));
    });
  });

  // Botões "Voltar"
  form.querySelectorAll('[data-prev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToStep(Number(btn.dataset.prev));
    });
  });

// Envio final
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const panel = form.querySelector('.form-panel.is-active');
  if (!validatePanel(panel)) return;

  const payload = Object.fromEntries(new FormData(form));

  // Checkbox desmarcado não aparece no FormData
  payload.termos = form.querySelector('#termos')?.checked || false;

  try {
  const response = await fetch('http://127.0.0.1:5000/api/matriculas', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload)
});

console.log('Status:', response.status);
console.log('URL:', response.url);

const texto = await response.text();

console.log('Resposta do servidor:', texto);

let data = {};

if (texto) {
  try {
    data = JSON.parse(texto);
  } catch (error) {
    console.error('Resposta não é JSON:', texto);
    return;
  }
}

    if (!response.ok) {
      if (data.erros) {
        Object.entries(data.erros).forEach(([campo, mensagem]) => {
          showError({ name: campo, id: campo }, mensagem, campo);
        });
      }
      return;
    }

    // Matrícula criada com sucesso
    window.location.href = '/html/definir-senha.html';

  } catch (error) {
    console.error('Erro ao enviar matrícula:', error);

    showError(
      { name: 'plano', id: 'plano' },
      'Não conseguimos confirmar sua matrícula agora. Tenta de novo em instantes.',
      'plano'
    );
  }
});

  /* ============ VALIDAÇÃO DE CADA ETAPA ============ */
  function validatePanel(panel) {
    if (!panel) return true;
    let isValid = true;

    const fields = Array.from(panel.querySelectorAll('input, select'));
    fields.forEach((field) => clearError(field));

    // Campos de texto/select obrigatórios (exceto radio/checkbox)
    fields
      .filter((f) => f.type !== 'radio' && f.type !== 'checkbox')
      .forEach((field) => {
        field.setAttribute('data-touched', 'true');
        if (field.required && !field.value.trim()) {
          showError(field, 'Preenche esse campo pra continuar.');
          isValid = false;
          return;
        }
        if (field.type === 'email' && field.value && !field.validity.valid) {
          showError(field, 'Digita um e-mail válido.');
          isValid = false;
        }
        if (field.id === 'cpf' && field.value && field.value.replace(/\D/g, '').length !== 11) {
          showError(field, 'CPF incompleto.');
          isValid = false;
        }
        if (field.id === 'telefone' && field.value && field.value.replace(/\D/g, '').length < 10) {
          showError(field, 'Telefone incompleto.');
          isValid = false;
        }
      });

    // Grupo de rádio "plano"
    const radioGroup = panel.querySelector('input[name="plano"]');
    if (radioGroup) {
      const checked = panel.querySelector('input[name="plano"]:checked');
      if (!checked) {
        showError(radioGroup, 'Escolhe um plano pra continuar.', 'plano');
        isValid = false;
      }
    }

    // Checkbox de termos
    const termos = panel.querySelector('#termos');
    if (termos) {
      if (!termos.checked) {
        showError(termos, 'Você precisa aceitar os termos pra concluir.', 'termos');
        isValid = false;
      }
    }

    return isValid;
  }

  function showError(field, message, name) {
    const key = name || field.name || field.id;
    const errorEl = document.querySelector(`[data-error-for="${key}"]`);
    if (errorEl) errorEl.textContent = message;
  }

  function clearError(field) {
    const key = field.name || field.id;
    const errorEl = document.querySelector(`[data-error-for="${key}"]`);
    if (errorEl) errorEl.textContent = '';
  }

  /* ============ RESUMO NA ETAPA 3 ============ */
  function renderSummary() {
    const summaryCard = document.getElementById('summary-card');
    if (!summaryCard) return;

    const nome = document.getElementById('nome')?.value || '—';
    const email = document.getElementById('email')?.value || '—';
    const telefone = document.getElementById('telefone')?.value || '—';
    const unidadeKey = document.getElementById('unidade')?.value || '';
    const planoKey = form.querySelector('input[name="plano"]:checked')?.value || '';

    const rows = [
      ['Nome', nome],
      ['E-mail', email],
      ['Telefone', telefone],
      ['Unidade', UNIDADE_LABELS[unidadeKey] || '—'],
      ['Plano', PLANO_LABELS[planoKey] || '—']
    ];

    summaryCard.innerHTML = rows
      .map(
        ([label, value]) => `
        <div class="summary-row">
          <span class="summary-row-label">${label}</span>
          <span class="summary-row-value">${escapeHtml(value)}</span>
        </div>`
      )
      .join('');
  }
}

/* ============ HELPER: escapar HTML ============ */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}