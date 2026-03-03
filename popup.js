// Toggle groups: which headers each one shows
const HEADER_GROUPS = [
  {
    id: 'authorization',
    patterns: ['authorization'],
  },
  {
    id: 'apikey',
    patterns: ['x-api-key', 'api-key', 'apikey', 'x-goog-api-key', 'x-amz-security-token'],
  },
  {
    id: 'tokens',
    patterns: ['x-auth-token', 'x-access-token', 'x-token', 'x-session-token', 'x-csrf-token'],
  },
  {
    id: 'cookie',
    patterns: ['cookie'],
  },
];

// Returns the group a header name belongs to, or null if none match
function getGroupId(headerName) {
  const lower = headerName.toLowerCase();
  for (const group of HEADER_GROUPS) {
    if (group.patterns.some((p) => lower.includes(p))) return group.id;
  }
  return null;
}

// ─── Active toggle state ──────────────────────────────────────────────────────
let activeToggles = {
  authorization: true,
  apikey: true,
  tokens: true,
  cookie: false,
};

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const entriesEl    = document.getElementById('entries');
const emptyStateEl = document.getElementById('emptyState');
const countEl      = document.getElementById('count');
const clearBtn     = document.getElementById('clearBtn');
const refreshBtn   = document.getElementById('refreshBtn');
const searchInput  = document.getElementById('searchInput');

let searchText = '';
searchInput.addEventListener('input', () => {
  searchText = searchInput.value.toLowerCase().trim();
  loadAndRender();
});

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  const tabId = await getCurrentTabId();
  if (!tabId) return;

  // Restore toggle state for this specific tab
  const storageKey = `toggles_${tabId}`;
  const saved = await chrome.storage.local.get(storageKey);
  if (saved[storageKey]) activeToggles = { ...activeToggles, ...saved[storageKey] };

  // Sync checkboxes with saved state
  for (const id of Object.keys(activeToggles)) {
    const el = document.getElementById(`toggle-${id}`);
    if (el) el.checked = activeToggles[id];
  }

  // Toggle listeners — save per tabId
  for (const id of Object.keys(activeToggles)) {
    const el = document.getElementById(`toggle-${id}`);
    if (!el) continue;
    el.addEventListener('change', () => {
      activeToggles[id] = el.checked;
      chrome.storage.local.set({ [storageKey]: activeToggles });
      loadAndRender();
    });
  }

  await loadAndRender();
}

async function getCurrentTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function loadAndRender() {
  const tabId = await getCurrentTabId();
  if (!tabId) return;
  const entries = await chrome.runtime.sendMessage({ type: 'GET_CAPTURED', tabId });
  render(entries);
}

refreshBtn.addEventListener('click', async () => {
  refreshBtn.classList.add('spinning');
  refreshBtn.addEventListener('animationend', () => refreshBtn.classList.remove('spinning'), { once: true });
  await loadAndRender();
});

clearBtn.addEventListener('click', () => {
  // Only clears the view — data stays in background so Refresh can restore it
  render([]);
});

// ─── Render ───────────────────────────────────────────────────────────────────
function render(entries) {
  // Flatten all headers and deduplicate by (name_lower, value)
  const seen = new Map(); // key: `${nameLower}||${value}` → { name, value, url, method, timestamp }

  for (const entry of entries) {
    // Filter by search text
    if (searchText && !entry.url.toLowerCase().includes(searchText)) continue;

    for (const { name, value } of entry.headers) {
      const groupId = getGroupId(name);

      // Filter by active toggle
      if (!groupId || !activeToggles[groupId]) continue;

      const key = `${name.toLowerCase()}||${value}`;
      if (!seen.has(key)) {
        seen.set(key, { name, value, url: entry.url, method: entry.method, timestamp: entry.timestamp });
      }
      // If already seen, keep the most recent
      else if (entry.timestamp > seen.get(key).timestamp) {
        seen.set(key, { name, value, url: entry.url, method: entry.method, timestamp: entry.timestamp });
      }
    }
  }

  const unique = [...seen.values()];

  // Clear list
  entriesEl.querySelectorAll('.entry').forEach((el) => el.remove());

  countEl.textContent = `${unique.length} unique`;

  if (unique.length === 0) {
    emptyStateEl.style.display = 'flex';
    return;
  }

  emptyStateEl.style.display = 'none';
  unique.forEach((item) => entriesEl.appendChild(createEntryEl(item)));
}

function createEntryEl({ name, value, url, method, timestamp }) {
  const div = document.createElement('div');
  div.className = 'entry';

  // URL row (source)
  const urlRow = document.createElement('div');
  urlRow.className = 'entry-url';

  const methodEl = document.createElement('span');
  methodEl.className = `method ${method}`;
  methodEl.textContent = method;

  const urlEl = document.createElement('span');
  urlEl.className = 'url-text';
  urlEl.textContent = url;
  urlEl.title = url;

  const timeEl = document.createElement('span');
  timeEl.className = 'time';
  timeEl.textContent = formatTime(timestamp);

  urlRow.appendChild(methodEl);
  urlRow.appendChild(urlEl);
  urlRow.appendChild(timeEl);
  div.appendChild(urlRow);

  // Fila del header
  const headersList = document.createElement('div');
  headersList.className = 'headers-list';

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
  div.appendChild(headersList);

  return div;
}

function formatTime(ts) {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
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

init();
