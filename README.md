# Auth Sniffer

A Chrome extension that captures auth headers from network requests and lets you copy them in one click — no DevTools needed.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)

## What it does

Every time you browse a site, Auth Sniffer watches outgoing network requests and picks up any authentication-related headers. They show up in the extension popup, ready to copy.

Useful when you need to grab a token to test an API, debug an auth flow, or replay a request in Postman — without digging through the Network tab in DevTools.

## Captured headers

| Group | Headers |
|-------|---------|
| **Authorization** | `Authorization` |
| **API Keys** | `x-api-key`, `api-key`, `apikey`, `x-goog-api-key`, `x-amz-security-token` |
| **X-Tokens** | `x-auth-token`, `x-access-token`, `x-token`, `x-session-token`, `x-csrf-token` |
| **Cookie** | `Cookie` *(off by default)* |

## Features

- One-click copy for any captured token
- Filter toggles per header group (per tab)
- URL search to find the request you care about
- Deduplicates repeated headers — shows the most recent value
- Clears automatically when the tab closes

## Privacy

**No data is ever stored or transmitted.** Captures live in memory only and are wiped the moment the tab closes. Nothing is written to disk, no remote calls are made.

## Install (unpacked)

1. Clone or download this repo
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the `auth-sniffer` folder
5. Pin the extension and start browsing

## Usage

1. Open any site
2. Click the Auth Sniffer icon in the toolbar
3. Auth headers from that tab appear automatically
4. Hit **Copy** next to any value

Use the toggles to show/hide header groups, and the search bar to filter by URL.
