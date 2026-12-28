# Wasib Khan’s portfolio

Open [index.html](index.html) locally or serve this directory with `python -m http.server 8000` and visit http://localhost:8000. No build step or environment variables are required.

## Request flow and authentication

1. A static host returns [index.html](index.html). The browser loads [style.css](style.css), the profile photo and [script.js](script.js).
2. The deferred script manages navigation, scroll effects and animations. Section links such as `#projects` stay on the page.
3. GitHub and LinkedIn links open external sites. Those sites manage their own sign-in. The email link opens the visitor’s configured mail app.

The portfolio has no login form, backend, protected routes or API calls. It collects no passwords and issues, stores and refreshes no tokens. The public email address is visible in the HTML.

## Manual checks

Open the mobile menu, navigate to Projects and follow the Java link. Check that Email Me opens a draft. In the browser Network panel, reload the page and check that all local assets load successfully.
