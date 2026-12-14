-- Preserve personally received Check/Cash gifts and exception metadata from production.
-- Copy before replacing tables; all rows and original foreign keys are retained.
PRAGMA defer_foreign_keys=ON;
DROP VIEW ministry_finance_entries;
DROP VIEW ministry_finance_source_entries;
CREATE TABLE csm_ops_personal_gifts_preserved (
 id TEXT PRIMARY KEY, donor_id TEXT NOT NULL, donor_json TEXT NOT NULL,
 received_by TEXT NOT NULL, method TEXT NOT NULL CHECK(method IN ('Personal Venmo','Personal Zelle','Personal PayPal','Check','Cash')),
 gift_date TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 reference TEXT NOT NULL, designation TEXT NOT NULL DEFAULT 'Hope Sojourns', note TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1, voided INTEGER NOT NULL DEFAULT 0,
 payload_json TEXT, delivery_status TEXT NOT NULL DEFAULT 'not_sent',
 request_json TEXT NOT NULL, created_at TEXT NOT NULL, actor TEXT NOT NULL
);
INSERT INTO csm_ops_personal_gifts_preserved SELECT * FROM csm_ops_personal_gifts;
CREATE TABLE csm_ops_personal_gift_movements_preserved (
 id TEXT PRIMARY KEY, gift_id TEXT NOT NULL REFERENCES csm_ops_personal_gifts_preserved(id),
 kind TEXT NOT NULL CHECK(kind IN ('transfer','expense','fee')),
 movement_date TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 reference TEXT NOT NULL, description TEXT NOT NULL, cleared_date TEXT,
 reversed INTEGER NOT NULL DEFAULT 0, request_json TEXT NOT NULL,
 created_at TEXT NOT NULL, actor TEXT NOT NULL
);
INSERT INTO csm_ops_personal_gift_movements_preserved SELECT * FROM csm_ops_personal_gift_movements;
CREATE TABLE csm_ops_personal_gift_files_preserved (
 id TEXT PRIMARY KEY, gift_id TEXT NOT NULL REFERENCES csm_ops_personal_gifts_preserved(id),
 object_key TEXT NOT NULL, file_name TEXT NOT NULL, media_type TEXT NOT NULL,
 size_bytes INTEGER NOT NULL, created_at TEXT NOT NULL, actor TEXT NOT NULL
);
INSERT INTO csm_ops_personal_gift_files_preserved SELECT * FROM csm_ops_personal_gift_files;
CREATE TABLE csm_ops_personal_gift_history_preserved (
 id TEXT PRIMARY KEY,gift_id TEXT NOT NULL REFERENCES csm_ops_personal_gifts_preserved(id),
 action TEXT NOT NULL,details_json TEXT NOT NULL,actor TEXT NOT NULL,created_at TEXT NOT NULL
);
INSERT INTO csm_ops_personal_gift_history_preserved SELECT * FROM csm_ops_personal_gift_history;
DROP TABLE csm_ops_personal_gift_history;
DROP TABLE csm_ops_personal_gift_files;
DROP TABLE csm_ops_personal_gift_movements;
DROP TABLE csm_ops_personal_gifts;
ALTER TABLE csm_ops_personal_gifts_preserved RENAME TO csm_ops_personal_gifts;
ALTER TABLE csm_ops_personal_gift_movements_preserved RENAME TO csm_ops_personal_gift_movements;
ALTER TABLE csm_ops_personal_gift_files_preserved RENAME TO csm_ops_personal_gift_files;
ALTER TABLE csm_ops_personal_gift_history_preserved RENAME TO csm_ops_personal_gift_history;
CREATE TRIGGER csm_ops_personal_gift_limit BEFORE INSERT ON csm_ops_personal_gift_movements WHEN
 NOT EXISTS(SELECT 1 FROM csm_ops_personal_gifts WHERE id=NEW.gift_id AND voided=0 AND payload_json IS NULL)
 OR NEW.amount_cents+(SELECT COALESCE(SUM(amount_cents),0) FROM csm_ops_personal_gift_movements WHERE gift_id=NEW.gift_id AND reversed=0)>(SELECT amount_cents FROM csm_ops_personal_gifts WHERE id=NEW.gift_id)
 BEGIN SELECT RAISE(ABORT,'Gift changed or movement exceeds funds held'); END;
CREATE INDEX csm_ops_personal_gift_movements_gift ON csm_ops_personal_gift_movements(gift_id);
CREATE VIEW ministry_finance_source_entries AS
 SELECT * FROM ministry_finance_core_sources
 UNION ALL
 SELECT 'csm-personal:'||g.id,g.id,'Personally received gifts',g.gift_date,
 COALESCE(json_extract(g.donor_json,'$.first_name')||' '||json_extract(g.donor_json,'$.last_name'),json_extract(g.donor_json,'$.name'),'Original donor'),
 g.donor_id,g.note,g.method,g.amount_cents,
 COALESCE((SELECT SUM(amount_cents) FROM csm_ops_personal_gift_movements m WHERE m.gift_id=g.id AND m.kind='fee' AND m.reversed=0),0),
 g.amount_cents-COALESCE((SELECT SUM(amount_cents) FROM csm_ops_personal_gift_movements m WHERE m.gift_id=g.id AND m.kind='fee' AND m.reversed=0),0),
 'receipt','HS',g.amount_cents/100.0,g.reference,NULL,'csm-personal',g.created_at,g.id
 FROM csm_ops_personal_gifts g WHERE g.voided=0
 AND NOT EXISTS(SELECT 1 FROM csm_distribution_inbox b JOIN financial_transactions f ON f.source_inbox_id=b.id WHERE b.source_record_id='personal:'||g.id)
 UNION ALL
 SELECT 'csm-personal-expense:'||m.id,m.id,'Personal gift expenses',m.movement_date,m.description,NULL,m.description,'Personally received funds',
 m.amount_cents,0,m.amount_cents,'expense','HS',0,m.reference,NULL,'csm-personal',m.created_at,m.id
 FROM csm_ops_personal_gift_movements m JOIN csm_ops_personal_gifts g ON g.id=m.gift_id
 WHERE m.kind='expense' AND m.reversed=0 AND g.voided=0
 AND NOT EXISTS(SELECT 1 FROM csm_distribution_inbox b JOIN financial_transactions f ON f.source_inbox_id=b.id WHERE b.source_record_id='personal:'||g.id);
CREATE VIEW ministry_finance_entries AS
 SELECT s.*,COALESCE(a.program,s.default_program) AS program,COALESCE(a.kind,s.default_kind) AS kind,
 COALESCE(a.restriction_note,'') AS restriction_note,COALESCE(a.revision,0) AS revision,
 COALESCE(a.created_in,'source') AS created_in
 FROM ministry_finance_source_entries s LEFT JOIN ministry_finance_assignments a ON a.entry_key=s.entry_key WHERE a.voided_at IS NULL;
CREATE TABLE csm_ops_personal_gift_overrides (gift_id TEXT PRIMARY KEY REFERENCES csm_ops_personal_gifts(id),missing_deposit INTEGER NOT NULL CHECK(missing_deposit IN (0,1)),missing_evidence INTEGER NOT NULL CHECK(missing_evidence IN (0,1)),reason TEXT NOT NULL,actor TEXT NOT NULL,created_at TEXT NOT NULL);
