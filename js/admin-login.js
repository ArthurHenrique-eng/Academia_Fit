// ============================================
// ACADEMIAFIT — admin-login.js
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('admin-login-form');
  const alertBox = document.getElementById('admin-login-alert');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.remove('is-visible');

    const login = document.getElementById('login').value.trim();
    const senha = document.getElementById('senha').value;

    try {
      const response = await fetch('http://127.0.0.1:5000/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ login, senha })
      });

      const data = await response.json();

      if (!response.ok) {
        alertBox.textContent = data.erro || 'Login ou senha inválidos.';
        alertBox.classList.add('is-visible');
        return;
      }

      window.location.href = '/html/admin-dashboard.html';
    } catch (error) {
      console.error('Erro ao fazer login de admin:', error);
      alertBox.textContent = 'Não foi possível conectar ao servidor. Tente novamente.';
      alertBox.classList.add('is-visible');
    }
  });
});