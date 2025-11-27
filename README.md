# Universal Newsroom Flow

This repository hosts the Universal newsroom application built with Vite, React, TypeScript, shadcn-ui, and Tailwind CSS.

## Local development

```sh
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>
npm install
npm run dev
```

The dev server listens on `http://localhost:8080` by default. Update the port in `vite.config.ts` if you need something different.

## Deployment

Build an optimized bundle with:

```sh
npm run build
```

Serve the output in `dist/` using any static site host or an HTTP server such as `npx serve dist`.

## Project structure

- `src/`: React application code
- `public/`: Static assets copied as-is
- `supabase/`: Backend configuration helpers
- `vite.config.ts`: Vite configuration and dev server settings

Feel free to tailor this project to your own tooling and hosting preferences.
