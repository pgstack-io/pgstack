# Documentation

Documentation for https://pgstack.io/docs, built with Astro, Starlight, and Pagefind.

## Local development

From the repository root, with Devbox installed:

```sh
make docs-up
```

Open http://127.0.0.1:4321/docs. Dependencies install automatically on first run.
Run `make docs-down` to stop the development server.
Use `make docs-install` after dependency changes. The root Devbox
environment provides Node.js, pnpm, and the Bun CLI runtime. The docs retain
their own pnpm lockfile.

```sh
make docs-check
make docs-build
make docs-test
```

Pagefind indexes production HTML. To test browser search locally, build first,
then run `devbox run "pnpm --dir docs run preview"` and open `/docs` on the
printed local origin.
Search is unavailable in Astro's development server.

## Content

Pages live in `src/content/docs/`. The homepage is `index.md`, and navigation is
configured in `astro.config.mjs`. Audit guides live in `audit/` and Access guides
in `access/`. Documents define their own H1 heading.

Package names and API identifiers in examples match their published packages.

## Images

Page-specific assets live in `public/images/<page-slug>/<image-name>` (for example,
`public/images/hosting/neon/database-permissions.png`). Branding lives in
`public/images/brand/`.

Markdown uses `/docs/images/...`. Frontmatter `image` paths can use the same root-relative URLs.
Published image URLs start with `https://pgstack.io/docs/images/`.

## Build output

`make docs-build` generates static HTML, images, the Pagefind search index, and
XML sitemaps in `docs/dist/`. The documentation sitemap is published at
`https://pgstack.io/docs/sitemap-index.xml`.
