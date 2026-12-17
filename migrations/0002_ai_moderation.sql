ALTER TABLE wishes ADD COLUMN visitor_id TEXT;
ALTER TABLE wishes ADD COLUMN ai_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE wishes ADD COLUMN ai_reason TEXT;
ALTER TABLE wishes ADD COLUMN moderated_at TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS wishes_visitor_id ON wishes (visitor_id);
