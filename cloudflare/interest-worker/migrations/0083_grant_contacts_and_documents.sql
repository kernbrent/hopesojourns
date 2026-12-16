ALTER TABLE ministry_grants ADD COLUMN contact_person_id TEXT REFERENCES people(id) ON DELETE SET NULL;
CREATE INDEX ministry_grants_contact_person ON ministry_grants(contact_person_id);
CREATE TABLE ministry_grant_documents (
 id TEXT PRIMARY KEY,
 grant_id TEXT NOT NULL REFERENCES ministry_grants(id),
 object_key TEXT NOT NULL UNIQUE,
 filename TEXT NOT NULL,
 media_type TEXT NOT NULL,
 file_size INTEGER NOT NULL CHECK(file_size BETWEEN 1 AND 10485760),
 created_at TEXT NOT NULL,
 created_by TEXT NOT NULL
);
CREATE INDEX ministry_grant_documents_by_grant ON ministry_grant_documents(grant_id,created_at);
