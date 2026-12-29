# Project website

The public project website lives in `website/` and is deployed through GitHub Pages.

- Source: `website/index.html`, `website/styles.css`, and `website/app.js`.
- Workflow: `.github/workflows/pages.yml`.
- Publishing source: GitHub Actions.
- The website is a static presentation and documentation entry point. It does not host the SDUI runtime, API, or any tenant data.

To activate publishing, open repository **Settings → Pages** and select **GitHub Actions** under Build and deployment. The Pages workflow then publishes updates from `feat/core-protocol-foundation`. Keep production deployment restricted to the reviewed branch policy before changing the workflow trigger to `main`.
