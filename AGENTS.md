# Repository Guidelines

## Project Structure & Module Organization
- Entry point lives in `App.tsx`; shared UI sits under `components/` (Sidebar, RequestPanel, PerformancePanel, KeyValueEditor).
- Request/response shapes and enums stay in `types.ts`; defaults and helper data in `constants.ts`.
- Utility scripts (e.g., `scriptExecutor` for pre-request logic and variable replacement) live in `utils/`; keep new helpers pure and typed.
- Vite config and static shell are in `vite.config.ts` and `index.html`; environment values load from `.env.local` (e.g., `GEMINI_API_KEY`).

## Build, Test, and Development Commands
- `npm install` - install dependencies.
- `npm run dev` - start Vite dev server for local iteration.
- `npm run build` - production build; check for TypeScript and bundling errors.
- `npm run preview` - serve the built bundle to smoke-test before publishing.
- `node test-script.js` - manual check of the pre-script/variable replacement helper; adapt as a quick regression script when editing `utils/scriptExecutor`.

## Coding Style & Naming Conventions
- TypeScript + React with functional components; prefer hooks and derived state over refs where possible.
- Use 4-space indentation (current codebase default); keep line breaks readable around JSX blocks.
- PascalCase for components/files under `components/`, camelCase for functions/variables, UPPER_SNAKE_CASE for constants.
- Keep shared types in `types.ts`; colocate small helper types near their usage when tightly scoped.

## Testing Guidelines
- No formal automated test suite yet; lean on `npm run build` and targeted scripts (`test-script.js`) to verify behavior.
- When adding tests, mirror Vite/React norms (Vitest + React Testing Library) and group specs by feature folder; name files `*.test.ts(x)` and favor scenario-based descriptions.

## Commit & Pull Request Guidelines
- Write imperative, concise commit messages; prefer conventional prefixes (`feat:`, `fix:`, `chore:`, `refactor:`) for clarity and history hygiene.
- PRs should state the user-facing goal, summarize key changes, and list manual checks (e.g., `npm run build`, `npm run preview`).
- Link related issues or tickets; include screenshots or short clips for UI-impacting changes and note any config/env updates.

## Security & Configuration Tips
- Store secrets (e.g., `GEMINI_API_KEY`) only in `.env.local`; never commit personal keys. Provide redacted examples when documenting env changes.
- Validate incoming request data in new utilities and avoid logging sensitive payloads in dev tools or console output.

Always respond in Chinese-simplified
