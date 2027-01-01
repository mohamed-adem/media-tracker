# Media Tracker frontend

Next.js App Router client for the Media Tracker API. See the [project README](../README.md) for features and full setup.

```bash
npm ci
NEXT_PUBLIC_API_URL=http://localhost:8080 npm run dev
```

`NEXT_PUBLIC_API_URL` is read at build time. It sets both the API address and the origin allowed by the Content Security Policy in `next.config.ts`.

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build |
| `npm run test:e2e` | Playwright tests with mocked APIs. Run `npm run build` first. |
