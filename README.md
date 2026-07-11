# namma-metro-navigator

Minimalistic and opinionated app for navigating the Namma Metro subway network: [https://namma-metro-navigator.pages.dev](https://namma-metro-navigator.pages.dev)

Data from [bmrcl-gtfs](https://github.com/Vonter/bmrcl-gtfs)

## Develop

- Install dependencies with `pnpm install` (or `npm install`)
- Process data with `pnpm data` (or `npm data`)
- Start local dev server with `pnpm run dev` (or `npm run dev`)
- Build site deployment assets with `pnpm run build` (or `npm run build`)

## Architecture

- Data sourced from [bmrcl-gtfs](https://github.com/Vonter/bmrcl-gtfs)
- Processing of data done by [scripts/process-gtfs.mjs](scripts/process-gtfs.mjs)
- Frontend built with [SvelteKit](https://kit.svelte.dev/)
- Hosted on [Cloudflare Pages](https://developers.cloudflare.com/pages/)

## License

The code is licensed under **MIT**. The data is available under **ODbL**.

## AI Declaration

Components of this repository, including code and documentation, were written with assistance from Claude AI.
