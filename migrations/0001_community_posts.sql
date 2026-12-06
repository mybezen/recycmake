CREATE TABLE IF NOT EXISTS community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_session_id text NOT NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 40),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 100),
  caption text NOT NULL CHECK (char_length(caption) BETWEEN 8 AND 500),
  category text NOT NULL CHECK (category IN ('Dekorasi', 'Penyimpanan', 'Aksesori', 'Furnitur ringan', 'Alat bantu')),
  difficulty text NOT NULL CHECK (difficulty IN ('Mudah', 'Sedang', 'Sulit')),
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS community_posts_feed_idx ON community_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS community_posts_owner_idx ON community_posts (owner_session_id, created_at DESC);
