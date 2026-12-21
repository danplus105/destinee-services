let db, genericContext;
const $=(s,c=document)=>c.querySelector(s);
const $$=(s,c=document)=>[...c.querySelectorAll(s)];

async function api(url,opt={}){const r=await fetch(url,opt);if(!r.ok)throw new Error(await r.text());return r.status===204?null:r.json()}
async function checkAuth(){try{const r=await api('/api/auth/me');if(r.user){showApp(r.user);await loadData()}else window.location.replace('/admin/login')}catch(e){window.location.replace('/admin/login')}}
function showApp(user){$('#admin-app').hidden=false;$('#admin-user').textContent=user.name}

$('#logout').onclick=async()=>{await api('/api/auth/logout',{method:'POST'});location.reload()};

async function loadData(){db=await api('/api/admin/data');render()}
function render(){renderMetrics();renderAppointments();renderLeads();renderOrders();renderContent();renderUsers();renderSettings()}

function renderMetrics(){
  $('#metrics').innerHTML=`<div class="metric"><strong>${db.appointments.length}</strong><span>Rendez-vous</span></div><div class="metric"><strong>${db.leads.length}</strong><span>Prospects</span></div><div class="metric"><strong>${db.orders.length}</strong><span>Commandes</span></div><div class="metric"><strong>${db.appointments.filter(x=>x.status==='Confirmé').length}</strong><span>Confirmés</span></div>`;
  $('#recent').innerHTML=db.appointments.slice(-4).reverse().map(a=>`<p><strong>${a.name}</strong> — ${a.service} <span class="status">${a.status}</span></p>`).join('');
}

function renderAppointments(filter=''){
  const q=filter.toLowerCase();
  $('#appointments-table').innerHTML=db.appointments.filter(a=>`${a.name} ${a.service}`.toLowerCase().includes(q)).map(a=>`<tr><td><strong>${a.name}</strong><br>${a.phone||''}</td><td>${a.service}</td><td>${a.date||''}</td><td>${a.time||''}</td><td><span class="status">${a.status}</span></td><td><button class="action" onclick="editAppointment('${a.id}')">Modifier</button><button class="action danger" onclick="deleteAppointment('${a.id}')">Supprimer</button></td></tr>`).join('');
}
$('#appointment-search').addEventListener('input',e=>renderAppointments(e.target.value));
window.editAppointment=id=>{const a=db.appointments.find(x=>x.id===id);const f=$('#appointment-edit');['id','name','phone','service','date','time','status','notes'].forEach(k=>f.elements[k]&&(f.elements[k].value=a[k]||''));$('#appointment-dialog').showModal()};
window.deleteAppointment=async id=>{if(confirm('Supprimer ce rendez-vous ?')){await api('/api/admin/appointments/'+id,{method:'DELETE'});loadData()}};
$('#add-appointment').onclick=()=>{$('#appointment-edit').reset();$('#appointment-edit').elements.id.value='';$('#appointment-dialog').showModal()};
$('#save-appointment').onclick=async e=>{e.preventDefault();const f=$('#appointment-edit'),data=Object.fromEntries(new FormData(f)),id=data.id;delete data.id;await api(id?'/api/admin/appointments/'+id:'/api/admin/appointments',{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});$('#appointment-dialog').close();loadData()};

function renderLeads(){
  $('#leads-table').innerHTML=db.leads.map(l=>`<tr><td><strong>${l.name}</strong><br>${l.phone||''}</td><td>${l.subject||''}</td><td>${l.type||''}</td><td><select onchange="updateLead('${l.id}',this.value)"><option ${l.status==='Nouveau'?'selected':''}>Nouveau</option><option ${l.status==='Contacté'?'selected':''}>Contacté</option><option ${l.status==='Qualifié'?'selected':''}>Qualifié</option><option ${l.status==='Converti'?'selected':''}>Converti</option></select></td><td><button class="action danger" onclick="deleteLead('${l.id}')">Supprimer</button></td></tr>`).join('');
}
window.updateLead=async(id,status)=>{await api('/api/admin/leads/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});loadData()};
window.deleteLead=async id=>{if(confirm('Supprimer ce prospect ?')){await api('/api/admin/leads/'+id,{method:'DELETE'});loadData()}};

function renderOrders(){
  $('#orders-table').innerHTML=(db.orders||[]).map(o=>`<tr><td>${o.customer||''}</td><td>${o.item||''}</td><td>${Number(o.amount||0).toLocaleString('fr-FR')} FCFA</td><td><span class="status">${o.status||''}</span></td><td><button class="action" onclick="editRecord('orders','${o.id}')">Modifier</button><button class="action danger" onclick="deleteRecord('orders','${o.id}')">Supprimer</button></td></tr>`).join('');
}

const settingsLabels={
  businessName:'Nom de l’entreprise',phone1:'Téléphone / WhatsApp 1',phone2:'Téléphone / WhatsApp 2',email:'E-mail',address:'Adresse',
  openingHours:'Horaires d’ouverture',coverage:'Zone d’intervention',whatsapp:'Numéro WhatsApp (indicatif international sans +)',facebook:'Facebook (URL)',instagram:'Instagram (URL)',linkedin:'LinkedIn (URL)',youtube:'YouTube (URL)',
  trustTitle:'Titre de confiance',trustText:'Texte de confiance',whyChooseUs:'Points de confiance (séparés par des point-virgules)',legalMentions:'Mentions / informations légales',
  tagline:'Slogan',heroTitle:'Titre principal',heroAccent:'Titre accentué',heroText:'Texte d’accueil',mission:'Mission affichée',
  aboutText:'Texte À propos',quote:'Citation',quoteText:'Description de la citation',travelFee:'Tarif frais de déplacement',
  trainingFee:'Tarif formations',domainNotes:'Notes domaine / hébergement'
};
function renderSettings(){
  $('#settings-form').innerHTML=Object.entries(settingsLabels).map(([key,label])=>{
    const value=db.settings[key]||'';const textarea=['heroText','aboutText','quoteText','mission'].includes(key);
    return `<label>${label}${textarea?`<textarea name="${key}" rows="3">${value}</textarea>`:`<input name="${key}" value="${value}">`}</label>`;
  }).join('');
}
$('#save-settings').onclick=async()=>{const data=Object.fromEntries(new FormData($('#settings-form')));await api('/api/admin/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});alert('Identité et textes enregistrés.')};

const collectionFields={
  services:[['title','Titre'],['description','Description'],['price','Prix'],['category','Catégorie']],
  articles:[['title','Titre'],['excerpt','Résumé'],['date','Date'],['category','Catégorie']],
  projects:[['title','Titre'],['description','Description'],['category','Catégorie'],['image','URL image']],
  documents:[['title','Titre'],['type','Type'],['url','Lien de téléchargement']]
};
function renderContent(){
  const collection=$('#collection-select').value,item=collectionFields[collection];
  $('#content-admin').innerHTML=(db[collection]||[]).map(x=>`<div class="content-row"><div><strong>${x.title||x.name||x.id}</strong><small>${item.map(([k])=>x[k]).filter(Boolean).slice(1,3).join(' • ')}</small></div><div><button class="action" onclick="editRecord('${collection}','${x.id}')">Modifier</button><button class="action danger" onclick="deleteRecord('${collection}','${x.id}')">Supprimer</button></div></div>`).join('');
}
$('#collection-select').addEventListener('change',renderContent);

function openGeneric(title,fields,item={},context){
  genericContext=context;$('#generic-title').textContent=title;
  $('#generic-fields').innerHTML=fields.map(([key,label,type])=>`<label>${label}${type==='textarea'?`<textarea name="${key}" rows="3">${item[key]||''}</textarea>`:`<input type="${type||'text'}" name="${key}" value="${item[key]||''}" ${key==='password'?'autocomplete="new-password"':''}>`}</label>`).join('');
  $('#generic-form').elements.id.value=item.id||'';
  $('#generic-dialog').showModal();
}
window.editRecord=(collection,id)=>{
  if(collection==='orders'){const o=db.orders.find(x=>x.id===id);openGeneric('Modifier la commande',[['customer','Client'],['item','Prestation'],['amount','Montant (FCFA)','number'],['status','Statut'],['createdAt','Date','date']],o,{type:'orders'});return}
  const fields=collectionFields[collection].map(([k,l])=>[k,l,k==='description'||k==='excerpt'? 'textarea':'text']);const item=db[collection].find(x=>x.id===id);openGeneric('Modifier l’élément',fields,item,{type:collection});
};
window.deleteRecord=async(collection,id)=>{if(confirm('Supprimer cet élément ?')){await api('/api/admin/'+collection+'/'+id,{method:'DELETE'});loadData()}};

$('#add-content').onclick=()=>{const c=$('#collection-select').value;const fields=collectionFields[c].map(([k,l])=>[k,l,k==='description'||k==='excerpt'?'textarea':'text']);openGeneric('Ajouter un élément',fields,{},{type:c})};
$('#add-order').onclick=()=>openGeneric('Ajouter une commande',[['customer','Client'],['item','Prestation'],['amount','Montant (FCFA)','number'],['status','Statut'],['createdAt','Date','date']],{status:'En attente'},{type:'orders'});

$('#save-generic').onclick=async e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData($('#generic-form'))),id=data.id;delete data.id;
  await api('/api/admin/'+genericContext.type+(id?'/'+id:''),{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  $('#generic-dialog').close();loadData();
};

function renderUsers(){
  $('#users-table').innerHTML=(db.users||[]).map(u=>`<div class="user-card"><strong>${u.name}</strong><br>${u.email}<br><small>${u.role||'Administrateur'}</small><div><button class="action" onclick="editUser('${u.id}')">Modifier</button><button class="action danger" onclick="deleteUser('${u.id}')">Supprimer</button></div></div>`).join('');
}
window.editUser=id=>{const u=db.users.find(x=>x.id===id);openGeneric('Modifier le gestionnaire',[['name','Nom'],['email','E-mail','email'],['password','Nouveau mot de passe'],['role','Rôle']],u,{type:'users'})};
window.deleteUser=async id=>{if(confirm('Supprimer ce gestionnaire ?')){await api('/api/admin/users/'+id,{method:'DELETE'});loadData()}};
$('#add-user').onclick=()=>openGeneric('Ajouter un gestionnaire',[['name','Nom'],['email','E-mail','email'],['password','Mot de passe'],['role','Rôle']],{role:'Administrateur'},{type:'users'});

$$('aside nav button').forEach(b=>b.onclick=()=>{$$('aside nav button').forEach(x=>x.classList.remove('active'));b.classList.add('active');$$('.admin-tab').forEach(x=>x.hidden=true);$('#'+b.dataset.tab).hidden=false;$('#page-title').textContent=b.textContent});
const adminMenu=$('#admin-menu-toggle');
if(adminMenu){
  const backdrop=$('#admin-menu-backdrop');
  adminMenu.onclick=()=>{
    const open=$('aside').classList.toggle('open');
    adminMenu.setAttribute('aria-expanded',String(open));
    if(backdrop) backdrop.classList.toggle('open',open);
  };
  const closeMenu=()=>{$('aside').classList.remove('open');adminMenu.setAttribute('aria-expanded','false');if(backdrop) backdrop.classList.remove('open')};
  if(backdrop) backdrop.addEventListener('click',closeMenu);
  $$('aside nav button').forEach(b=>b.addEventListener('click',closeMenu));
  $('#logout').addEventListener('click',closeMenu);
}
checkAuth();
