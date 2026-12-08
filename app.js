const SUPABASE_URL = 'https://odebwhlaljpmdzdzpbmt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_L1k9lVZQ_gr7-EUlrnJLIA_pTOpiwAl';

let nexusSupabase = null;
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
  window.scrollTo({ top: 0, behavior: 'smooth' });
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

async function loadProfile() {
  if (!session || !nexusSupabase) {
    profile = null;
    return;
  }
  const { data, error } = await nexusSupabase.from('profiles').select('name, role').eq('id', session.user.id).maybeSingle();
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
  if (!session || !nexusSupabase) {
    programs = [];
  } else {
    const { data, error } = await nexusSupabase.from('programs').select('*').order('created_at', { ascending: false });
    if (error) console.error(error);
    programs = data || [];
  }
  document.getElementById('program-count').textContent = programs.length;
}

async function refreshUser() {
  if (!nexusSupabase) return;
  const { data } = await nexusSupabase.auth.getSession();
  session = data.session;
  await loadProfile();
  updateNavigation();
  await loadPrograms();
}

document.querySelectorAll('[data-view]').forEach(button => {
  button.addEventListener('click', () => showView(button.dataset.view));
});

document.querySelectorAll('[data-auth-tab]').forEach(tab => {
  tab.addEventListener('click', () => showAuthTab(tab.dataset.authTab));
});

document.querySelectorAll('[data-admin-tab]').forEach(tab => {
  tab.addEventListener('click', () => showAdminTab(tab.dataset.adminTab));
});

document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!nexusSupabase) return toast('Nexus wordt nog geladen. Probeer het zo meteen opnieuw.');
  const { error } = await nexusSupabase.auth.signInWithPassword({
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
  if (!nexusSupabase) return toast('Nexus wordt nog geladen. Probeer het zo meteen opnieuw.');
  const name = document.getElementById('signup-name').value.trim();
  const { error } = await nexusSupabase.auth.signUp({
    email: document.getElementById('signup-email').value.trim(),
    password: document.getElementById('signup-password').value,
    options: { data: { name } }
  });
  if (error) return toast(error.message);
  toast('Account aangemaakt. Controleer je e-mail en log daarna in.');
  showAuthTab('login');
});

document.getElementById('logout-button').addEventListener('click', async () => {
  if (!nexusSupabase) return;
  await nexusSupabase.auth.signOut();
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
  if (!nexusSupabase) return toast('Loginbibliotheek niet beschikbaar');
  const name = document.getElementById('creator-name').value.trim();
  const program = {
    name: document.getElementById('program-name').value.trim(),
    creator: name,
    type: document.getElementById('program-type').value,
    description: document.getElementById('program-description').value.trim(),
    created_by: session.user.id
  };
  const { error } = await nexusSupabase.from('programs').insert(program);
  if (error) return toast(error.message);
  await nexusSupabase.from('profiles').update({ name }).eq('id', session.user.id);
  event.target.reset();
  await loadPrograms();
  toast('Programma toegevoegd');
  showView('create');
});

if (!window.supabase?.createClient) {
  toast('Nexus kon de loginbibliotheek niet laden. Vernieuw de pagina en controleer je internetverbinding.');
} else {
  nexusSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  nexusSupabase.auth.onAuthStateChange(() => setTimeout(() => refreshUser(), 0));
  refreshUser();
}
