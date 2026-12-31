# Web GUI

The pages are [Lit](https://lit.dev) elements in `src/`, bundled by esbuild to one ES module, `dist/otbr-app.js`. The CMake build does this too.

```bash
npm install --ignore-scripts
npm run build
```

`src/components/` holds the parts of [Ring UI](https://github.com/JetBrains/ring-ui) that the pages use, in Lit. They are copied from [buku-app](https://github.com/THETCR/buku-app) at `6adf8b6` under the license in `src/components/LICENSE`, without its brand fonts and without the profile and services of the header; a pseudo link also forwards `aria-current`, and the toggle and slider have larger touch areas.

`src/topology.js` and `src/validate.js` have no dependencies, so that `tests/web/test_topology.js` can load them.
