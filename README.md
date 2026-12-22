# A Cast of Crabs

A fun lil' game about moving crabs

## Dev stuff

### What does it run on?

- [Svelte](https://svelte.dev/docs/svelte/overview) with [routing](https://github.com/EmilTholin/svelte-routing) (not Sveltekit)
- [Express server](https://expressjs.com/en/starter/installing.html)
- [Sanity hosted database](https://www.sanity.io) and content editor
- OAuth using Passport middleware, and Google as auth provider.
- [Bootstrap](https://getbootstrap.com/docs/5.3/getting-started/introduction/) and [Bootswatch](https://bootswatch.com/)
- https://pixijs.com/
- Physics: https://rapier.rs/docs/

### Architecture

```
  Frontend (Svelte)
       |
       |
  Backend (Express)
       |
       |
  Hosted database (Sanity) ---- Content Editor (Sanity Studio)
```

### Usage

- [Create a new repo](https://github.com/new?template_name=svelte-express-sanity-oauth-template&template_owner=thomax) from this template or run `git clone https://github.com/thomax/svelte-express-sanity-oauth-template.git` in your terminal
- Create a project on the free developer license over at [Sanity](https://www.sanity.io/manage?new-project)
- Create local `.env` files based on the `.env.example` files
  - In `backend/.env` you need
    - OAuth client id and client secret. Get them at [Google Cloud Console](https://console.cloud.google.com/) or another OAuth provider of your preference.
    - Sanity project id, dataset name and a secret token to let the backend edit data. Get these at [Sanity.io](https://www.sanity.io/manage).
  - In `sanity-studio/.env` you need need the project id and dataset name
- Oh yeah, and while you're at [Sanity.io](https://www.sanity.io/manage), under the API tab for you project, make sure to enable CORS origin for `http://localhost:3000` (the express server needs access).
- In your terminal, run `npm install && npm run dev` in the `frontend`, `backend` and `sanity-studio` folders.
- Point your browser to http://localhost:5173 and you're off!

### When the schema or queries change

TypeScript types for Sanity documents and GROQ query results are generated from the studio schema (`sanity-studio/schemaTypes`) and the `defineQuery()` calls in `backend/src`.

After changing either:

1. In `sanity-studio`, run `npm run typegen`. This regenerates `backend/src/sanity.types.ts` and copies it to `frontend/src/sanity.types.ts`. Don't edit those files by hand.
2. Run `npm run typecheck` in `backend` and `npm run check` in `frontend` to find code that no longer matches the new types.
3. Deploy the studio (`npm run deploy` in `sanity-studio`) if the hosted studio should get the schema change.

Queries that return whole documents are typed with the schema types, e.g. `client.fetch<Match | null>(...)`. Only wrap a query in `defineQuery()` (from `groq`, which you'd need to install in `backend`) if its projection changes the shape. Typegen then generates a `<Name>QueryResult` type for it.

## FAQ

Q: Why is the UI in the frontend so ugly?

A: Because its bones are bare
