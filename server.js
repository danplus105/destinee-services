const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'db.json');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const SEED_DB_PATH = path.join(__dirname, 'data', 'db.json');
if (!fs.existsSync(DB_PATH) && fs.existsSync(SEED_DB_PATH)) {
  fs.copyFileSync(SEED_DB_PATH, DB_PATH);
}
const readDb = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const writeDb = (db) => fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'changez-cette-cle-session-destinee-services',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'destinee-services' });
});

const requireAdmin = (req, res, next) => req.session.admin ? next() : res.status(401).json({ error: 'Authentification requise' });
const id = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

app.get('/api/content', (req, res) => {
  const db = readDb();
  res.json({ settings: db.settings, services: db.services, articles: db.articles, projects: db.projects, documents: db.documents });
});

app.post('/api/leads', (req, res) => {
  const db = readDb();
  const lead = { id: id('l'), name: req.body.name || '', phone: req.body.phone || '', type: req.body.type || 'Demande', subject: req.body.subject || '', status: 'Nouveau', createdAt: new Date().toISOString().slice(0,10), ...req.body };
  db.leads.push(lead); writeDb(db); res.status(201).json(lead);
});

app.post('/api/appointments', (req, res) => {
  const db = readDb();
  const appointment = { id: id('a'), status: 'En attente', ...req.body };
  db.appointments.push(appointment); writeDb(db); res.status(201).json(appointment);
});

// Provider adapter seam: replace this mock implementation with a hosted checkout
// session from the selected Mobile Money/card provider in production.
app.post('/api/payments/checkout', (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Montant invalide' });
  res.json({
    mode: 'mock',
    reference: id('PAY'),
    message: 'Flux de paiement prêt à être connecté au prestataire.'
  });
});

app.post('/api/auth/login', async (req, res) => {
  const db = readDb();
  const user = db.users.find(u => u.email.toLowerCase() === String(req.body.email || '').toLowerCase());
  if (!user) return res.status(401).json({ error: 'Identifiants incorrects' });
  const hash = user.passwordHash || await bcrypt.hash(user.password || '', 12);
  const passwordMatches = user.passwordHash ? await bcrypt.compare(req.body.password || '', hash) : (req.body.password === user.password);
  if (!passwordMatches) return res.status(401).json({ error: 'Identifiants incorrects' });
  if (!user.passwordHash) { user.passwordHash = hash; delete user.password; writeDb(db); }
  req.session.admin = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ user: req.session.admin });
});

app.post('/api/auth/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/auth/me', (req, res) => res.json({ user: req.session.admin || null }));

app.get('/api/admin/data', requireAdmin, (req, res) => res.json(readDb()));

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = readDb();
  db.settings = { ...db.settings, ...req.body };
  writeDb(db);
  res.json(db.settings);
});

for (const collection of ['orders', 'users']) {
  app.post(`/api/admin/${collection}`, requireAdmin, async (req, res) => {
    const db = readDb();
    const item = { id: id(collection[0]), ...req.body };
    if (collection === 'users' && item.password) item.passwordHash = await bcrypt.hash(item.password, 12);
    delete item.password;
    db[collection].push(item);
    writeDb(db);
    res.status(201).json(item);
  });
  app.put(`/api/admin/${collection}/:id`, requireAdmin, async (req, res) => {
    const db = readDb();
    const i = db[collection].findIndex(x => x.id === req.params.id);
    if (i < 0) return res.status(404).json({ error: 'Élément introuvable' });
    const update = { ...req.body };
    if (collection === 'users' && update.password) {
      update.passwordHash = await bcrypt.hash(update.password, 12);
      delete update.password;
    }
    db[collection][i] = { ...db[collection][i], ...update };
    writeDb(db);
    res.json(db[collection][i]);
  });
  app.delete(`/api/admin/${collection}/:id`, requireAdmin, (req, res) => {
    const db = readDb();
    db[collection] = db[collection].filter(x => x.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });
}

app.delete('/api/admin/leads/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.leads = db.leads.filter(x => x.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

app.put('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  const db = readDb(); const i = db.appointments.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Rendez-vous introuvable' });
  db.appointments[i] = { ...db.appointments[i], ...req.body }; writeDb(db); res.json(db.appointments[i]);
});
app.post('/api/admin/appointments', requireAdmin, (req, res) => {
  const db = readDb(); const item = { id: id('a'), status: 'En attente', ...req.body }; db.appointments.push(item); writeDb(db); res.status(201).json(item);
});
app.delete('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  const db = readDb(); db.appointments = db.appointments.filter(x => x.id !== req.params.id); writeDb(db); res.json({ ok: true });
});

for (const collection of ['articles','services','projects','documents']) {
  app.post(`/api/admin/${collection}`, requireAdmin, (req, res) => {
    const db = readDb(); const item = { id: id(collection[0]), ...req.body }; db[collection].push(item); writeDb(db); res.status(201).json(item);
  });
  app.put(`/api/admin/${collection}/:id`, requireAdmin, (req, res) => {
    const db = readDb(); const i = db[collection].findIndex(x => x.id === req.params.id);
    if (i < 0) return res.status(404).json({ error: 'Élément introuvable' });
    db[collection][i] = { ...db[collection][i], ...req.body }; writeDb(db); res.json(db[collection][i]);
  });
  app.delete(`/api/admin/${collection}/:id`, requireAdmin, (req, res) => {
    const db = readDb(); db[collection] = db[collection].filter(x => x.id !== req.params.id); writeDb(db); res.json({ ok: true });
  });
}

app.put('/api/admin/leads/:id', requireAdmin, (req, res) => {
  const db = readDb(); const i = db.leads.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Prospect introuvable' });
  db.leads[i] = { ...db.leads[i], ...req.body }; writeDb(db); res.json(db.leads[i]);
});

app.get('/admin/login', (req, res) => {
  if (req.session.admin) return res.redirect('/admin');
  res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
});
app.get('/admin', (req, res) => {
  if (!req.session.admin) return res.redirect('/admin/login');
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});
const publicPages = {
  '/apropos': 'apropos.html',
  '/services': 'services.html',
  '/realisations': 'realisations.html',
  '/actualites': 'actualites.html',
  '/documents': 'documents.html',
  '/contact': 'contact.html',
  '/demande': 'demande.html',
  '/rendez-vous': 'rendez-vous.html',
  '/paiement': 'paiement.html'
};
for (const [route, file] of Object.entries(publicPages)) {
  app.get(route, (req, res) => res.sendFile(path.join(__dirname, 'public', file)));
}
app.listen(PORT, () => console.log(`DESTINEE SERVICES disponible sur http://localhost:${PORT}`));
