# Community storage setup

Community posts are shared between visitors. Photos stay in the private Vercel Blob store and are served through the app's community image route; owners are identified by an anonymous, HTTP-only browser session cookie.

1. Create a Neon project and copy its pooled connection string from **Connect** into `DATABASE_URL` in `.env.local`.
2. In Neon **SQL Editor**, run [`../migrations/0001_community_posts.sql`](../migrations/0001_community_posts.sql), then [`../migrations/0002_private_community_images.sql`](../migrations/0002_private_community_images.sql).
3. Create a private Vercel Blob store and copy its read/write token into `BLOB_READ_WRITE_TOKEN` in `.env.local`.
4. Restart `npm run dev`.

The app also uses the existing Upstash credentials to limit posting to five submissions per hour per browser session and IP. Keep the Blob token and database URL server-only; do not prefix them with `NEXT_PUBLIC_`.

Projects and completion checkboxes still live in the user's browser. The UI only enables sharing after all steps are checked; the server cannot independently confirm completion until projects are stored server-side.
