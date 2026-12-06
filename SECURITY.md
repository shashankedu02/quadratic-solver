# Security

This is a static page. It has no server, no accounts, no cookies and makes no network requests except for its own files. Everything you type stays in your browser.

## Report a problem
Open a private security advisory on GitHub ("Security" tab, "Report a vulnerability"), or email shashank.edu02@gmail.com. Please do not file public issues for vulnerabilities. Expect a reply within a week. A wrong root for some input is a bug, not a vulnerability: use a normal issue.

## What is protected
- **Content-Security-Policy** meta tag: scripts only from this site, no plugins, no outside connections, no forms to other sites.
- **No dependencies**: `package.json` has none, so there is nothing to patch. A test (`tests/budget.test.js`) fails if the page starts loading anything from another host.
- **Hostile input**: values like `1e308`, `NaN`, huge URLs and 500 repeated parameters are covered by tests so the page cannot freeze or show a wrong answer.
- **Service worker**: caches only same-origin files from a fixed list.

## Not covered
- GitHub Pages cannot send HTTP headers, so the page relies on a CSP meta tag. A meta tag cannot set `frame-ancestors`, so another site could show this page inside a frame (clickjacking). There is nothing to click that changes data, so the impact is low.
- Anyone who can push to the repository can change the page. Use two-factor sign-in on the GitHub account.
- Old versions stay available through browser caches and the service worker until the cache name changes.
