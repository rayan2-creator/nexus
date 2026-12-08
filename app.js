const STORAGE_KEY = 'nexus-data-v1';

const demoData = {
  users: [
    { id: 1, name: 'Sami', status: 'Actief' },
    { id: 2, name: 'Mila', status: 'Actief' },
    { id: 3, name: 'Rayan', status: 'Actief' }
  ],
  programs: [
    { id: 1, name: 'School Quiz', creator: 'Sami', type: 'Quiz', description: 'Een quiz voor leerlingen.', createdAt: 'Vandaag' },
    { id: 2, name: 'Afvalgame', creator: 'Mila', type: 'Mini-game', description: 'Leer afval de juiste plek geven.', createdAt: 'Gisteren' }
  ],
  messages: []
};

let data = loadData();

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(demoData);
  } catch {
    return structuredClone(demoData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  updateStats();
}

function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = value;
  return node.innerHTML;
}

function showView(viewName) {
  document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
  document.getElementById(`${viewName}-view`).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showTab(tabName) {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
  document.getElementById(`${tabName}-panel`).classList.add('active');
}

function updateStats() {
  document.getElementById('program-count').textContent = data.programs.length;
  document.getElementById('user-count').textContent = data.users.length;
  document.getElementById('message-count').textContent = data.messages.length;
}

function renderPrograms() {
  const list = document.getElementById('program-list');
  if (!data.programs.length) {
    list.innerHTML = '<div class="list-item"><p>Nog geen programma’s gemaakt.</p></div>';
    return;
  }
  list.innerHTML = data.programs.map(program => `
    <article class="list-item">
      <div><h3>${escapeHtml(program.name)}<span class="badge">${escapeHtml(program.type)}</span></h3><p>door ${escapeHtml(program.creator)} · ${escapeHtml(program.description)}</p></div>
      <div class="actions"><button class="action" data-delete-program="${program.id}">Verwijderen</button></div>
    </article>`).join('');
}

function renderUsers() {
  const list = document.getElementById('user-list');
  list.innerHTML = data.users.map(user => `
    <article class="list-item">
      <div><h3>${escapeHtml(user.name)}<span class="badge">${escapeHtml(user.status)}</span></h3><p>${data.programs.filter(p => p.creator === user.name).length} programma's</p></div>
      <div class="actions">
        <button class="action" data-message-user="${user.id}">Melding sturen</button>
        <button class="action danger" data-toggle-user="${user.id}">${user.status === 'Geblokkeerd' ? 'Deblokkeren' : 'Blokkeren'}</button>
      </div>
    </article>`).join('');
}

function renderMessages() {
  const list = document.getElementById('message-list');
  if (!data.messages.length) {
    list.innerHTML = '<div class="list-item"><p>Nog geen meldingen verstuurd.</p></div>';
    return;
  }
  list.innerHTML = data.messages.map(message => `
    <article class="list-item"><div><h3>${escapeHtml(message.recipient)}</h3><p>${escapeHtml(message.text)}</p></div><span class="badge">${escapeHtml(message.time)}</span></article>
  `).join('');
}

function renderAll() {
  renderPrograms();
  renderUsers();
  renderMessages();
  updateStats();
}

function toast(text) {
  const element = document.getElementById('toast');
  element.textContent = text;
  element.classList.add('show');
  setTimeout(() => element.classList.remove('show'), 2200);
}

document.querySelectorAll('[data-view]').forEach(button => {
  button.addEventListener('click', () => showView(button.dataset.view));
});

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => showTab(tab.dataset.tab));
});

document.getElementById('program-form').addEventListener('submit', event => {
  event.preventDefault();
  const creator = document.getElementById('creator-name').value.trim();
  const program = {
    id: Date.now(),
    name: document.getElementById('program-name').value.trim(),
    creator,
    type: document.getElementById('program-type').value,
    description: document.getElementById('program-description').value.trim(),
    createdAt: 'Vandaag'
  };
  data.programs.unshift(program);
  if (!data.users.some(user => user.name.toLowerCase() === creator.toLowerCase())) {
    data.users.push({ id: Date.now(), name: creator, status: 'Actief' });
  }
  saveData();
  renderAll();
  event.target.reset();
  toast('Programma toegevoegd');
  showView('admin');
  showTab('programs');
});

document.addEventListener('click', event => {
  const deleteButton = event.target.closest('[data-delete-program]');
  if (deleteButton) {
    data.programs = data.programs.filter(program => String(program.id) !== deleteButton.dataset.deleteProgram);
    saveData(); renderAll(); toast('Programma verwijderd');
  }

  const messageButton = event.target.closest('[data-message-user]');
  if (messageButton) {
    const user = data.users.find(item => String(item.id) === messageButton.dataset.messageUser);
    document.getElementById('message-user').value = user.id;
    document.getElementById('message-recipient').textContent = `Aan: ${user.name}`;
    document.getElementById('message-dialog').showModal();
  }

  const toggleButton = event.target.closest('[data-toggle-user]');
  if (toggleButton) {
    const user = data.users.find(item => String(item.id) === toggleButton.dataset.toggleUser);
    user.status = user.status === 'Geblokkeerd' ? 'Actief' : 'Geblokkeerd';
    saveData(); renderAll(); toast(`${user.name} is ${user.status === 'Geblokkeerd' ? 'geblokkeerd' : 'gedeblokkeerd'}`);
  }
});

document.getElementById('close-dialog').addEventListener('click', () => {
  document.getElementById('message-dialog').close();
});

document.getElementById('message-form').addEventListener('submit', event => {
  event.preventEvent?.();
  event.preventDefault();
  const user = data.users.find(item => String(item.id) === document.getElementById('message-user').value);
  const text = document.getElementById('message-text').value.trim();
  data.messages.unshift({ recipient: user.name, text, time: 'Zojuist' });
  saveData(); renderAll();
  event.target.reset();
  document.getElementById('message-dialog').close();
  showTab('messages');
  toast('Melding verstuurd');
});

document.getElementById('reset-demo').addEventListener('click', () => {
  data = structuredClone(demoData);
  saveData(); renderAll(); toast('Demo gegevens hersteld');
});

renderAll();
