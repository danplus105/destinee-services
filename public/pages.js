const navToggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.topbar nav');
if (navToggle && nav) navToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});

async function loadPublicContent() {
  try {
    const response = await fetch('/api/content');
    if (!response.ok) return;
    const data = await response.json();
    const services = document.querySelector('[data-services]');
    if (services) services.innerHTML = data.services.map(s => `<article class="card"><h3>${s.title}</h3><p class="muted">${s.description}</p><div class="price">${s.price}</div></article>`).join('');
    const projects = document.querySelector('[data-projects]');
    if (projects) projects.innerHTML = data.projects.map(p => `<article class="project"><div class="project-placeholder">${p.image ? `<img src="${p.image}" alt="${p.title}">` : p.category}</div><div class="project-body"><small>${p.category}</small><h3>${p.title}</h3><p class="muted">${p.description}</p></div></article>`).join('');
    const articles = document.querySelector('[data-articles]');
    if (articles) articles.innerHTML = data.articles.map(a => `<article class="card"><small>${a.category} • ${a.date}</small><h3>${a.title}</h3><p class="muted">${a.excerpt}</p></article>`).join('');
    const documents = document.querySelector('[data-documents]');
    if (documents) documents.innerHTML = data.documents.map(d => `<a class="document-link" href="${d.url}"><strong>${d.title}</strong><span>${d.type} ↓</span></a>`).join('');
  } catch (_) {}
}

loadPublicContent();

document.querySelectorAll('[data-submit]').forEach(form => form.addEventListener('submit', async event => {
  event.preventDefault();
  const status = form.querySelector('.status');
  status.textContent = 'Envoi...';
  const response = await fetch(form.dataset.submit, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(form)))
  });
  status.textContent = response.ok ? 'Demande enregistrée. Nous vous contacterons prochainement.' : 'Une erreur est survenue.';
  if (response.ok) form.reset();
}));
