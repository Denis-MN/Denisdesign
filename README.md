# denisdesign.dev

The website for Denis, Creative Designer. Websites for NGOs that people trust.

Plain HTML, CSS and JavaScript, with GSAP animations loaded from jsDelivr. No build step.

## Files
- `index.html` the whole site (Home, Work, Services, About, Start a project, Ficha Uchi case study)
- `styles.css` all styles, with light and dark mode
- `app.js` page routing, animations and the brief form
- `img/` screenshots, photos, logo, share image
- `.htaccess` HTTPS, caching, compression and security headers for Hostinger
- `404.html`, `robots.txt`, `sitemap.xml`

## Editing
- Contact email: top of `app.js` (`CONTACT_EMAIL`), plus the email links in `index.html`
- Text: edit `index.html` directly. Each page is a `<div class="view" data-view="...">` block.
- New project: copy a `work-card` block in the Work section and add its screenshot to `img/`

## Deploying
Every push to `main` deploys to Hostinger automatically through the Git webhook.
Never edit files on the server directly, since the next deploy will overwrite them.

## Preview locally
Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000
