# AstroK Key activation route

GitHub Pages serves the app. The existing AstroK Cloudflare Pages gateway forwards activation requests to the Telegram Worker through a service binding. Both public routes use the same activation records and signing key.

The original API routes are in `public/gateway.mjs`, copied from the existing AstroK gateway. Keep them in sync if the production API gateway changes.

Deploy this directory with `wrangler pages deploy public --project-name astrok-pro-auth-gateway --branch main --force`.
