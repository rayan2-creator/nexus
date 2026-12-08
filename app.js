const SUPABASE_URL = 'https://odebwhlaljpmdzdzpbmt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_L1k9lVZQ_gr7-EUlrnJLIA_pTOpiwAl';

let supabase = null;
let session = null;
let profile = null;
let programs = [];

function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = value ?? '';
  return node.innerHTML;
}

function toast(text) {
  const element = document.getElementById('toast');
  if (!element) return;
  element.textContent = text;
  element.classList.add('show');
  setTimeout(() => element.classList.remove('show'), 2200);
}

function showView(viewName) {
  if (['create', 'admin'].includes(viewName) && !session) viewName = 'auth';
  if (viewName === 'admin' && profile?.role !== 'admin') {
    toast('Alleen beheerders kunnen dit openen');
    viewName = 'home';
  }
  document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
  document.getElementById(`${viewName}-view`)?.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth');
}

function showAuthTab(tabName) {
  document.querySelectorAll('[data-auth-tab]').forEach(tab => tab.classList.toggle('active', tab.dataset.authTab === tabName));
  document.getElementById('login-form').classList.toggle('hidden', tabName !== 'login');
  document.getElementById('signup-form').classList.toggle('hidden', tabName !== 'signup');
}

function showAdminTab(tabName) {
  document.querySelectorAll('[data-admin-tab]').forEach(tab => tab.classList.toggle('active', tab.dataset.adminTab === tabName));
  document.getElementById('admin-programs').classList.toggle('active', tabName === 'programs');
  document.getElementById('admin-users').classList.toggle('active', tabName === 'users');
}

async function loadSupabase() {
  if (!window.supabase) {
    await new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/@supabase/supabase-js@2';
      script.onload = resolve;
      script.onerror = resolve;
      document.head.appendChild(script);
    });
  }
  if (!window.supabase?.createClient) {
    toast('Nexus kan de loginbibliotheek niet laden. Controleer je internetverbinding en blokkeer geen scripts.');
    return false;
  }
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  return true;
}

async function loadProfile() {
  if (!session || !supabase) {
    profile = null;
    return;
  }
  const { data, error } = await supabase.from('profiles').select('name, role').eq('id', session.user.id).maybeSingle();
  if (error) console.error(error);
  profile = data;
}

function updateNavigation() {
  const loggedIn = Boolean(session);
  document.getElementById('login-nav').classList.toggle('hidden', loggedIn);
  document.getElementById('logout-button').classList.toggle('hidden', !loggedIn);
  document.getElementById('admin-nav').classList.toggle('hidden', !loggedIn || profile?.role !== 'admin');
  document.getElementById('hero-action').dataset.view = loggedIn ? 'create' : 'auth';
  document.getElementById('hero-action').textContent = loggedIn ? 'Nieuw programma' : 'Inloggen om te beginnen';
}

async function loadPrograms() {
  if (!session || !supabase) {
    programs = [];
  } else {
    const { data, error } = await supabase.from('programs').select('*').order('created_at', { ascending: false });
    if (error) console.error(error);
    programs = data || [];
  }
  document.getElementById('program-count').textContent = programs.length;
  renderPrograms();
  if (profile?.role === 'admin') await renderAdmin();
}

function renderPrograms() {
  const list = document.getElementById('program-list');
  if (!list) return;
  if (!programs.length) {
    list.innerHTML = '<div class="list-item"><p>Nog geen programma’s gemaakt.</p></div>';
    return;
  }
  list.innerHTML = programs.map(program => `
    <article class="list-item">
      <div><h3>${escapeHtml(program.name)}<span class="badge">${escapeHtml(program.type)}</span></h3><p>door ${escapeHtml(program.creator)} · ${escapeHtml(program.description)}</p></div>
    </article>`).join('');
}

async function renderAdmin() {
  if (!supabase) return;
  const { data: adminPrograms } = await supabase.from('programs').select('*').order('created_at', { ascending: false });
  document.getElementById('admin-program-list').innerHTML = (adminPrograms || []).map(program => `
    <article class="list-item"><div><h3>${escapeHtml(program.name)}<span class="badge">${escapeHtml(program.type)}</span></h3><p>door ${escapeHtml(program.creator)}</p></div>
    <button class="action danger" data-delete-program="${program.id}">Verwijderen</button></article>`).join('') || '<div class="list-item"><p>Geen programma’s.</p></div>';

  const { data: users } = await supabase.from('profiles').select('id, name, role, created_at').order('created_at', { ascending: false });
  document.getElementById('admin-user-list').innerHTML = (users || []).map(user => `
    <article class="list-item"><div><h3>${escapeHtml(user.name || 'Gebruiker')}<span class="badge">${escapeHtml(user.role)}</span></h3></div></article>`).join('') || '<div class="list-item"><p>Geen gebruikers.</p></div>';
}

async function refreshUser() {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  session = data.session;
  await loadProfile();
  updateNavigation();
  await loadPrograms();
}

// Navigation and tabs are installed independently so they work even before login setup finishes.
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
document.querySelectorAll('[data-auth-tab]').forEach(tab => tab.addEventListener('click', () => showAuthTab(tab.dataset.authTab)));
document.querySelectorAll('[data-admin-tab]').forEach(tab => tab.addEventListener('click', () => showAdminTab(tab.dataset.adminTab)));

document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!supabase) return toast('Loginbibliotheek wordt geladen. Probeer het na enkele seconden opnieuw.');
  const { error } = await supabase.auth.signInWithPassword({
    email: document.getElementById('login-email').value.trim(),
    password: document.getElementById('login-password').value
  });
  if (error) return toast(error.message);
  await refreshUser();
  toast('Je bent ingelogd');
  showView('create');
});

document.getElementById('signup-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!supabase) return toast('Loginbibliotheek wordt geladen. Probeer het na enkele seconden opnieuw.');
  const name = document.getElementById('signup-name').value.trim();
  const { error } = await supabase.auth.signUp({
    email: document.getElementById('signup-email').value.trim(),
    password: document.getElementById('signup-password').value,
    options: { data: { name } }
  });
  if (error) return toast(error.message);
  toast('Account aangemaakt. Controleer eventueel je e-mail en log daarna in.');
  showAuthTab('login');
});

document.getElementByById?.('logout-button')?.addEventListener('click', async () => {
  if (!supabase) return;
  await supabase.auth.signOut();
  session = null;
  profile = null;
  updateNavigation();
  await loadPrograms();
  toast('Uitgelogd');
  showView('home');
});

document.getElementById('program-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!session) return showView('auth');
  if (!supabase) return toast('Loginbibliotheek niet beschikbaar');
  const name = document.getElementById('creator-name').value.trim();
  const program = {
    name: document.getElementById('program-name').value.trim(),
    creator: name,
    type: document.getElementById('program-type').value,
    description: document.getElementById('program-description').value.trim(),
    created_by: session.user.id
  };
  const { error } = await supabase.from('programs').insert(program);
  if (error) return toast(error.message);
  await supabase.from('profiles').update({ name }).eq('id', session.user.id);
  event.target.reset();
  await loadPrograms();
  toast('Programma toegevoegd');
  showView('program-list');
});

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-delete-program]');
  if (!button) return;
  if (profile?.role !== 'admin') return toast('Alleen beheerders kunnen verwijderen');
  const { error } = await supabase.from('programs').delete().eq('id', button.dataset.deleteProgram);
  if (error) return toast(error.message);
  await loadPrograms();
  toast('Programma verwijderd');
});

(async () => {
  const ready = await loadSupabase();
  if (!ready) return;
  supabase.auth.onAuthStateChange(async () => refreshUser());
  await refreshUser();
})();
