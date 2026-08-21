// ============================================
// ACADEMIAFIT — definir-senha.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('definir-form');
  const alertBox = document.getElementById('definir-alert');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    alertBox.classList.remove('is-visible');

    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;
    const confirmarSenha = document.getElementById('confirmar-senha').value;

    if (senha !== confirmarSenha) {
      document.getElementById('confirmar-senha-error').textContent = 'As senhas não coincidem.';
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/api/auth/definir-senha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha })
      });

      const data = await response.json();

      if (!response.ok) {
        alertBox.textContent = data.erro || 'Não foi possível definir a senha.';
        alertBox.classList.add('is-visible');
        return;
      }

      alertBox.style.background = 'rgba(76, 175, 80, 0.12)';
      alertBox.style.borderColor = 'rgba(76, 175, 80, 0.35)';
      alertBox.style.color = '#7fd989';
      alertBox.textContent = 'Senha definida com sucesso! Redirecionando para o login...';
      alertBox.classList.add('is-visible');

      setTimeout(() => {
        window.location.href = '/html/login.html';
      }, 1800);
    } catch (error) {
      console.error('Erro ao definir senha:', error);
      alertBox.textContent = 'Não foi possível conectar ao servidor. Tente novamente.';
      alertBox.classList.add('is-visible');
    }
  });

  function clearErrors() {
    document.querySelectorAll('.form-error').forEach((el) => (el.textContent = ''));
  }
});