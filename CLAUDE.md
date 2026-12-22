# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build and Development Commands

```bash
pnpm dev              # Start development server at localhost:4321
pnpm build            # Build for production
pnpm preview          # Preview production build locally
pnpm lint             # Run ESLint
pnpm lint:fix         # Run ESLint with auto-fix
pnpm typecheck        # TypeScript type checking
```

## Tech Stack

- **Astro 7.x** — fully static build (`output: 'static'`, no adapter),
  served as Cloudflare Workers static assets (see `wrangler.jsonc`)
- **No UI framework** — interactivity is small inline `<script>` blocks
- **Tailwind CSS v4** with Vite plugin
- **TypeScript** in strict mode
- **Plausible Analytics** for privacy-friendly pageview tracking (initialized in `Head.astro`)
- **pnpm** package manager

## Architecture

### Rendering Strategy

- `output: 'static'` — every page and endpoint (including
  `robots.txt.ts`) is prerendered to HTML/assets at build time. There is
  no server runtime.
- The build emits everything to `dist/`, which `wrangler` serves as
  static assets. `pnpm deploy` runs `astro build && wrangler deploy`.
- **Client-side interactivity**: small inline `<script>` blocks, no
  hydration framework.

### Component Organization

- **Astro components** (`.astro`) for all content
- Client-side behavior lives in per-component inline `<script>` blocks
  (e.g. `ThemeToggle.astro`, `MobileNav.astro`), re-initialized on
  `astro:after-swap` for view transitions
- Props interfaces always named `Props` with optional fields having defaults

### Data Layer

- **Content collections** in `src/content/` with Zod validation
- **Static data** in `src/data/` (speaking.ts, uses.ts)
- **Site constants** in `src/lib/site.ts` (navigation, social links, metadata)

### Markdown pages

- Every page using `PageLayout` has a Markdown twin at the same path + `.md`
  (home is `/index.md`), served by `*.md.ts` endpoints in `src/pages` that
  use `src/lib/markdown.ts`.
- `Head.astro` and `Footer.astro` link to the Markdown twin automatically.
- A NEW page needs a matching `.md.ts` endpoint and an entry in
  `src/pages/llms.txt.ts`.
- New MDX components used in content must be handled in `contentToMarkdown`
  in `src/lib/markdown.ts`, or the build throws.

## Code Style

### Formatting (Prettier)

- 2 spaces, single quotes, no semicolons, trailing commas (es5)
- `bracketSameLine: true` for .astro files

### Import Order

1. External packages → 2. Astro components → 3. Internal modules (`@/`) → 4. Type imports → 5. Assets

### Naming

- **Files**: `kebab-case.ts` for utilities, `PascalCase.astro/tsx` for components
- **Variables/Functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE
- **Types**: PascalCase

### Styling

- Tailwind utility classes only (avoid custom CSS)
- Use `cn()` from `@/utils/utils.ts` for class merging
- Mobile-first responsive design (default → sm → md → lg)
- Supports light and dark mode via `.dark` class on `<html>`

### Design vocabulary

The site has a consistent "blueprint" visual language — reuse these
rather than inventing new treatments:

- **Page headers**: `PageHeader.astro` (`title` + optional `subtitle`),
  centered, `text-2xl → md:text-4xl`.
- **Section separators**: `Separator.astro` — a full-bleed dashed rule
  with `FramePlus` corner marks and an optional centered mono `label`.
- **Accent cards**: `ACCENT_CARD` from `@/lib/styles.ts` — bordered
  surface with a left-edge foreground rule that fades in on hover.
- **Grayscale → color**: imagery is `grayscale` and animates to full
  color on hover (`group-hover:grayscale-0`, ~500ms).
- **Link underline**: `link-underline` utility (animated underline);
  prose links use an offset underline that darkens on hover.
- **Motion**: entrance animations use the `cubic-bezier(0.16, 1, 0.3, 1)`
  ease curve; all motion is gated behind `prefers-reduced-motion`.
- **Cursive accents**: `font-cursive` (Reenie Beanie) for playful asides.

## Key Files

- `src/lib/site.ts` - Site metadata, navigation links, social links
- `src/content.config.ts` - Content collection schemas
- `src/utils/utils.ts` - `cn()` utility, `formatDate()`
- `src/utils/blog-helpers.ts` - Blog post fetching and sorting
- `src/utils/og-image.ts` - Cloudinary OG image URL generation
- `src/lib/markdown.ts` - Markdown export helpers (`getMarkdownPath`, `contentToMarkdown`)

## Environment Variables

- `PUBLIC_CLOUDINARY_CLOUD_NAME` - Cloudinary cloud name, used by
  `src/utils/og-image.ts` to build dynamic Open Graph image URLs.

## Git Workflow

- Conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`
- Run `pnpm build` before committing
