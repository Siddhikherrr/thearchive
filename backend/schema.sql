CREATE TABLE entries (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  entry_date DATE,
  data JSONB NOT NULL DEFAULT '{}',
  photos JSONB NOT NULL DEFAULT '[]',
  favourite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX entries_type_date ON entries(type, entry_date DESC);
