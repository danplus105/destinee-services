const $ = (s, c=document) => c.querySelector(s);
const cards = (items, type) => items.map((x,i) => type === 'service'
  ? `<article class="service-card"><span>0${i+1}</span><h3>${x.title}</h3><p>${x.description}</p><strong>${x.price}</strong></article>`
  : type === 'project'
  ? `<article class="project-card"><div class="project-image">${x.image ? `<img src="${x.image}" alt="">` : '<span>DESTINÉE SERVICES</span>'}</div><div><small>${x.category}</small><h3>${x.title}</h3><p>${x.description}</p></div></article>`
  : `<article class="article-card"><small>${x.category || 'Actualité'} • ${x.date || ''}</small><h3>${x.title}</h3><p>${x.excerpt || ''}</p></article>`).join('');

async function loadContent(){
  const r = await fetch('/api/content'); const data = await r.json();
  const s=data.settings||{};
  if(s.heroTitle) $('#hero-title').innerHTML = `${s.heroTitle}<br><em id="hero-accent">${s.heroAccent||''}</em>`;
  if(s.heroText) $('#hero-text').textContent=s.heroText;
  if(s.mission) $('#mission-text').textContent=s.mission;
  if(s.aboutText) $('#about-text').textContent=s.aboutText;
  if(s.quote) $('#quote-text').textContent=`« ${s.quote} »`;
  if(s.quoteText) $('#quote-description').textContent=s.quoteText;
  $('#services-list').innerHTML = cards(data.services,'service');
  $('#projects-list').innerHTML = cards(data.projects,'project');
  $('#articles-list').innerHTML = cards(data.articles,'article');
  $('#documents-list').innerHTML = data.documents.map(d => `<a class="document" href="${d.url}" download><span>PDF</span><div><small>${d.type}</small><strong>${d.title}</strong></div><b>↓</b></a>`).join('');
}

document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const el = document.querySelector(a.getAttribute('href')); if(el){ e.preventDefault(); el.scrollIntoView({behavior:'smooth'}); $('.nav-toggle').classList.remove('open'); }
}));
$('.nav-toggle').addEventListener('click',()=>document.querySelector('header nav').classList.toggle('open'));

async function submit(form, url){
  const status = $('.form-status',form); status.textContent='Envoi...';
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
  status.textContent=r.ok?'Demande enregistrée. Nous vous contacterons prochainement.':'Une erreur est survenue.';
  if(r.ok) form.reset();
}
$('#request-form').addEventListener('submit',e=>{e.preventDefault(); submit(e.target,'/api/leads')});
$('#appointment-form').addEventListener('submit',e=>{e.preventDefault(); submit(e.target,'/api/appointments')});
$('#payment-form').addEventListener('submit',async e=>{
  e.preventDefault(); const status=$('.form-status',e.target); status.textContent='Initialisation...';
  const r=await fetch('/api/payments/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});
  const data=await r.json(); status.textContent=r.ok ? `${data.message} Référence : ${data.reference}` : 'Paiement indisponible.';
});
loadContent();
