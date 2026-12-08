# Run or host Room Designer

If you are using an existing published site, open it in a modern browser. There is nothing to install. See the [user guide](USER_GUIDE.md) for using the app.

The distribution includes all runtime code, catalogue data and fonts. It has no backend, login requirement, API key, runtime package dependencies or mandatory build step.

## Update an existing GitHub Pages repository

1. Export a JSON backup from the app before changing hosts or browser data.
2. Unzip the release archive and copy the **contents** of `room-designer/` into your existing repository. Keep the folder structure, including `dist/` and `.github/`.
3. Review your changes, commit and push to the repository's deployment branch.
4. Use the repository's existing Pages publishing method. The included Actions workflow targets `main`; adjust it if your repository uses a different branch.

Updating an app at the same website address normally keeps the browser's autosaved project. Moving to a different address requires JSON export/import. No project data is uploaded to GitHub by the app.

## GitHub Pages with the included workflow

1. Put the distribution at your repository root, including `.github/`, `dist/`, `package.json` and `README.md`.
2. In **Settings → Pages**, choose **GitHub Actions** as the deployment source.
3. Push to `main`, or run **Actions → Test and deploy Room Designer → Run workflow**.
4. Open the published URL shown by the Pages deployment.

The workflow runs the static checks and tests, then publishes `dist/`. No custom repository secrets are required. Relative asset URLs support GitHub project paths without a base-path edit. The static guide is published alongside the app at `guide.html`, for example `https://codebrain.github.io/room-designer/guide.html`; the calculation reference is `calculations.html`. The source folder name `dist` is not part of those canonical URLs. Compatibility pages redirect `/dist/guide.html`, `/dist/calculations.html` and `/dist/` to the published files, preserving section anchors.

For branch publishing instead, choose **Deploy from a branch → main → /(root)**. The root entry redirects to `dist/`. Disable the included deployment workflow if using this method so a single mechanism publishes the site.

## Run locally

Serve the `dist/` directory over HTTP. Opening the HTML directly with `file://` does not reliably support modules, data loading or workers.

```bash
python -m http.server 8080 --directory dist
```

On Windows, `py -m http.server 8080 --directory dist` is also suitable. Open `http://localhost:8080/` for the app or `http://localhost:8080/guide.html` for the guide. Node is needed only for development checks, not to serve the prebuilt app.

## Browser and data notes

Use a current browser with JavaScript, ES modules, Web Workers, Canvas and `DecompressionStream` support. GitHub Pages supplies HTTPS.

Autosave is specific to the browser and site address, including the local server's port. Keep JSON backups before clearing storage, changing hosts or leaving a private browsing session. The included guide and fonts make no external service requests.

Numerical room modes run in a Web Worker on the visitor's device; no calculation server is required. Larger or finer meshes take more time and memory. Keep the tab open while solving. Mesh fields are session caches; reopening an exported design requires recalculation. Geometry, solver settings, measurements and A/B definitions remain in JSON backups.
