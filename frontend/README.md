# Pawnhop frontend

The full installation guide is in the repository root: `../README.md`.

```bash
cp .env.example .env
npm ci
npm run dev
```

The application sends real requests to the Spring Boot API. With the default
`VITE_API_BASE_URL=/api`, Vite proxies requests to `http://localhost:8080`.
Run `npm run build` to validate TypeScript and create a production bundle.
