-- One row for each thing that can be edited: a job, a certificate, a website and so on.
CREATE TABLE items (
  section TEXT NOT NULL CHECK (section IN ('profile', 'roles', 'education', 'certificates', 'skills', 'sites', 'links', 'highlights', 'press')),
  id TEXT NOT NULL CHECK (id <> ''),
  position INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  data TEXT NOT NULL CHECK (json_valid(data)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (section, id)
) STRICT, WITHOUT ROWID;

-- Signed-in browsers. Only a fingerprint of each sign-in is kept.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
