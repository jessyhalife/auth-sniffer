// Headers considered "auth" — can be extended
const AUTH_HEADER_PATTERNS = [
  'authorization',
  'cookie',
  'x-api-key',
  'x-auth-token',
  'x-access-token',
  'x-token',
  'x-session-token',
  'x-csrf-token',
  'api-key',
  'apikey',
  'token',
  'bearer',
  'x-amz-security-token',
  'x-goog-api-key',
];

const entries = [];
let filterText = '';

const entriesEl = document.getElementById('entries');
const emptyStateEl = document.getElementById('emptyState');
const countEl = document.getElementById('count');
const filterInput = document.getElementById('filter');
const clearBtn = document.getElementById('clearBtn');

// Listen to all finished requests
chrome.devtools.network.onRequestFinished.addListener((request) => {
  const { method, url, headers } = request.request;

  const authHeaders = headers.filter(({ name }) =>
    AUTH_HEADER_PATTERNS.some((pattern) => name.toLowerCase().includes(pattern))
  );

  if (authHeaders.length === 0) return;

  const entry = { method, url, headers: authHeaders, id: Date.now() };
  entries.unshift(entry); // most recent first

  renderEntries();
});

filterInput.addEventListener('input', (e) => {
  filterText = e.target.value.toLowerCase();
  renderEntries();
});

clearBtn.addEventListener('click', () => {
  entries.length = 0;
  renderEntries();
});

function renderEntries() {
  const filtered = filterText
    ? entries.filter((e) => e.url.toLowerCase().includes(filterText))
    : entries;

  countEl.textContent = `${filtered.length} capture${filtered.length !== 1 ? 's' : ''}`;

  if (filtered.length === 0) {
    emptyStateEl.style.display = 'flex';
    // Clear entries but keep empty state
    const existing = entriesEl.querySelectorAll('.entry');
    existing.forEach((el) => el.remove());
    return;
  }

  emptyStateEl.style.display = 'none';

  // Simple re-render: clear and redraw
  const existing = entriesEl.querySelectorAll('.entry');
  existing.forEach((el) => el.remove());

  filtered.forEach((entry, index) => {
    const el = createEntryEl(entry, index === 0);
    entriesEl.appendChild(el);
  });
}

function createEntryEl(entry, isNew) {
  const div = document.createElement('div');
  div.className = `entry${isNew ? ' new' : ''}`;

  // URL row
  const urlRow = document.createElement('div');
  urlRow.className = 'entry-url';

  const methodEl = document.createElement('span');
  methodEl.className = `method ${entry.method}`;
  methodEl.textContent = entry.method;

  const urlEl = document.createElement('span');
  urlEl.className = 'url-text';
  urlEl.textContent = entry.url;
  urlEl.title = entry.url;

  urlRow.appendChild(methodEl);
  urlRow.appendChild(urlEl);
  div.appendChild(urlRow);

  // Headers
  const headersList = document.createElement('div');
  headersList.className = 'headers-list';

  entry.headers.forEach(({ name, value }) => {
    const row = document.createElement('div');
    row.className = 'header-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'header-name';
    nameEl.textContent = name;

    const valueEl = document.createElement('span');
    valueEl.className = 'header-value';
    valueEl.textContent = value;
    valueEl.title = value;

    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', () => copyToClipboard(value, copyBtn));

    row.appendChild(nameEl);
    row.appendChild(valueEl);
    row.appendChild(copyBtn);
    headersList.appendChild(row);
  });

  div.appendChild(headersList);
  return div;
}

function copyToClipboard(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = '✓ Copied';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = 'Copy';
      btn.classList.remove('copied');
    }, 1500);
  });
}
