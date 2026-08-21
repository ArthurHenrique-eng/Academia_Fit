// ============================================
// ACADEMIAFIT — login.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  const alertBox = document.getElementById('login-alert');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    alertBox.classList.remove('is-visible');

    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;

    try {
      const response = await fetch('http://127.0.0.1:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, senha })
      });

      const data = await response.json();

      if (!response.ok) {
        alertBox.textContent = data.erro || 'Não foi possível entrar. Confira seus dados.';
        alertBox.classList.add('is-visible');
        return;
      }

      window.location.href = '/html/dashboard.html';
    } catch (error) {
      console.error('Erro ao fazer login:', error);
      alertBox.textContent = 'Não foi possível conectar ao servidor. Tente novamente.';
      alertBox.classList.add('is-visible');
    }
  });

  function clearErrors() {
    document.querySelectorAll('.form-error').forEach((el) => (el.textContent = ''));
  }
});