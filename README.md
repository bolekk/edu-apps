# Educational Apps

A collection of small, interactive learning apps: hands-on explorers for
geometry and 3D, numbers, combinatorics, Scratch programming and a few games.

## Running Locally

Serve the folder with any static web server and open it in a browser:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

## Structure

```
index.html          menu
<app>/              one folder per app: index.html, app.js (or script.js), style.css
fonts/              shared, self-hosted fonts (fonts.css + woff2 files)
vendor/three/       vendored three.js, used by the 3D apps
```

## Design Principles

- **Client-side only.** Plain HTML, CSS and JavaScript running in the browser.
- **No build step.** Simply edit a file and reload.
- **Self-contained.** Pages make no requests to other sites. All third-party
    code we use is copied into this repo.

## Third-Party Code

| What | Where | Used by | License |
|---|---|---|---|
| Outfit, Nunito, Andika fonts (Google Fonts, Latin subset) | `fonts/` | all apps | SIL OFL 1.1 |
| three.js 0.188.0 (core + `OrbitControls`) | `vendor/three/` | `cubes`, `cubenets`, `cubes-problem` | MIT |

Each folder includes its license file. The three.js version is recorded in
`vendor/three/VERSION`.

## License

Everything else is MIT, see [LICENSE](LICENSE).
