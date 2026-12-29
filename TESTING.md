# Expansion testing

This branch serves the unlisted https://desgame.ca/testing game. Anyone with the address or an invite link can play. Keep this branch separate from the production release.

Run `node qa/testing-expansion.mjs` to simulate and replay matches. With esbuild installed, run `node test-build.cjs` to create the testing Worker in dist/testing. Deploy only with the dedicated wrangler.testing.jsonc configuration. Keep the testing D1 database separate. The client reads shared original artwork, fonts and sounds from the main site and uses separate browser storage, game APIs and invite URLs.
