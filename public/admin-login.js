const form = document.querySelector('#login-form');
const error = document.querySelector('#login-error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  error.textContent = '';
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  submit.textContent = 'Connexion...';

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    if (!response.ok) throw new Error('Identifiants incorrects');
    window.location.replace('/admin');
  } catch (e) {
    error.textContent = 'E-mail ou mot de passe incorrect.';
  } finally {
    submit.disabled = false;
    submit.textContent = 'Se connecter';
  }
});
