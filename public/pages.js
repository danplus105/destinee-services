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
    const s = data.settings || {};
    document.querySelectorAll('[data-business-name]').forEach(el => el.textContent = s.businessName || 'DESTINEE SERVICES');
    const footer = document.querySelector('footer');
    if (footer) {
      const points=(s.whyChooseUs||'').split(';').filter(Boolean);
      footer.className='site-footer';
      footer.innerHTML=`<div class="footer-trust"><span class="kicker">Pourquoi nous choisir</span><h2>${s.trustTitle||'Votre projet mérite un partenaire fiable'}</h2><p>${s.trustText||''}</p><div class="trust-points">${points.map(p=>`<span>✓ ${p}</span>`).join('')}</div></div>
        <div class="footer-grid">
          <section><h3>${s.businessName||'DESTINEE SERVICES'}</h3><p>${s.address||''}</p><p>${s.openingHours||''}</p></section>
          <section><h3>Nous contacter</h3><a href="tel:+241${(s.phone1||'').replace(/\\D/g,'')}">${s.phone1||''}</a><a href="tel:+241${(s.phone2||'').replace(/\\D/g,'')}">${s.phone2||''}</a><a href="mailto:${s.email||''}">${s.email||''}</a></section>
          <section><h3>Accès rapides</h3><a href="/services">Services & tarifs</a><a href="/realisations">Nos réalisations</a><a href="/demande">Demande de devis</a><a href="/rendez-vous">Prise de rendez-vous</a></section>
          <section><h3>Suivez-nous</h3><div class="social-links">${[['Facebook',s.facebook],['Instagram',s.instagram],['LinkedIn',s.linkedin],['YouTube',s.youtube]].filter(([,u])=>u).map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')||'<span>Réseaux à compléter</span>'}</div></section>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${s.businessName||'DESTINEE SERVICES'}</span><span>${s.legalMentions||''}</span></div>`;
    }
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
