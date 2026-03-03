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
  'x-amz-security-token',
  'x-goog-api-key',
];

// In-memory map: tabId → array of captured entries
const capturedByTab = {};

chrome.webRequest.onSendHeaders.addListener(
  (details) => {
    const { tabId, method, url, requestHeaders } = details;
    if (tabId < 0 || !requestHeaders) return;

    const authHeaders = requestHeaders.filter(({ name }) =>
      AUTH_HEADER_PATTERNS.some((pattern) => name.toLowerCase().includes(pattern))
    );

    if (authHeaders.length === 0) return;

    if (!capturedByTab[tabId]) capturedByTab[tabId] = [];

    // Skip exact duplicates for the same URL
    const isDuplicate = capturedByTab[tabId].some(
      (e) =>
        e.url === url &&
        e.headers.length === authHeaders.length &&
        e.headers.every((h, i) => h.name === authHeaders[i].name && h.value === authHeaders[i].value)
    );
    if (isDuplicate) return;

    capturedByTab[tabId].unshift({
      method,
      url,
      headers: authHeaders,
      timestamp: Date.now(),
    });

    // Max 100 entries per tab to avoid memory bloat
    if (capturedByTab[tabId].length > 100) {
      capturedByTab[tabId] = capturedByTab[tabId].slice(0, 100);
    }
  },
  { urls: ['*://*/*'] },
  ['requestHeaders', 'extraHeaders']
);

// Clean up captures and toggles when a tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete capturedByTab[tabId];
  chrome.storage.local.remove(`toggles_${tabId}`);
});

// Popup requests data for the current tab
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_CAPTURED') {
    sendResponse(capturedByTab[message.tabId] || []);
  }
  if (message.type === 'CLEAR_TAB') {
    delete capturedByTab[message.tabId];
    sendResponse({ ok: true });
  }
  return true;
});
