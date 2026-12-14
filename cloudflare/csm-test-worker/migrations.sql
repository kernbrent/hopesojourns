

CREATE TABLE csm_ops_admin_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  user_agent_hash TEXT
);

CREATE INDEX csm_ops_admin_sessions_expiry_idx ON csm_ops_admin_sessions (expires_at);

CREATE TABLE csm_ops_admin_login_attempts (
  key_hash TEXT PRIMARY KEY,
  failure_count INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL,
  blocked_until TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX csm_ops_admin_login_attempts_updated_idx ON csm_ops_admin_login_attempts (updated_at);

CREATE TABLE csm_ops_admin_credentials (
  id TEXT PRIMARY KEY CHECK (id = 'primary'),
  algorithm TEXT NOT NULL CHECK (algorithm = 'PBKDF2-SHA256'),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  iterations INTEGER NOT NULL CHECK (iterations BETWEEN 100000 AND 1000000),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_ops_audit_events (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  metadata_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX csm_ops_audit_events_created_idx ON csm_ops_audit_events (created_at DESC);

CREATE TABLE csm_ops_paypal_transactions (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  reference_transaction_id TEXT,
  event_code TEXT NOT NULL,
  transaction_date TEXT NOT NULL,
  updated_date TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('received', 'sent')),
  currency TEXT NOT NULL,
  gross REAL NOT NULL,
  fee REAL NOT NULL,
  net REAL NOT NULL,
  counterparty_name TEXT,
  counterparty_email TEXT,
  counterparty_phone TEXT,
  address_status TEXT,
  shipping_name TEXT,
  address_line_1 TEXT,
  address_line_2 TEXT,
  city TEXT,
  region TEXT,
  postal_code TEXT,
  country_code TEXT,
  item_title TEXT,
  item_id TEXT,
  item_details_json TEXT NOT NULL DEFAULT '[]',
  product_detected TEXT NOT NULL CHECK (product_detected IN ('HopeSojourns', 'JoshBeyondBorders', 'ChristianSteps', 'Unassigned')),
  product_override TEXT CHECK (product_override IS NULL OR product_override IN ('HopeSojourns', 'JoshBeyondBorders', 'ChristianSteps', 'Unassigned')),
  invoice_number TEXT,
  custom_number TEXT,
  subject TEXT,
  note TEXT,
  ending_balance REAL,
  raw_json TEXT NOT NULL,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  UNIQUE (transaction_id, event_code)
);

CREATE INDEX csm_ops_paypal_transactions_date_idx ON csm_ops_paypal_transactions (transaction_date DESC);
CREATE INDEX csm_ops_paypal_transactions_direction_idx ON csm_ops_paypal_transactions (direction, transaction_date DESC);
CREATE INDEX csm_ops_paypal_transactions_product_idx ON csm_ops_paypal_transactions (product_detected, product_override, transaction_date DESC);
CREATE INDEX csm_ops_paypal_transactions_email_idx ON csm_ops_paypal_transactions (counterparty_email);

CREATE TABLE csm_ops_paypal_sync_state (
  id TEXT PRIMARY KEY CHECK (id = 'primary'),
  last_success_at TEXT,
  oldest_synced_at TEXT,
  newest_synced_at TEXT,
  last_scope TEXT,
  last_result_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE csm_ops_paypal_sync_runs (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('recent', 'full')),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  searched_from TEXT,
  searched_through TEXT,
  records_found INTEGER NOT NULL DEFAULT 0,
  records_inserted INTEGER NOT NULL DEFAULT 0,
  records_updated INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  error_code TEXT
);

CREATE INDEX csm_ops_paypal_sync_runs_started_idx ON csm_ops_paypal_sync_runs (started_at DESC);



CREATE TABLE csm_ops_csm_master_donors (
  id TEXT PRIMARY KEY,
  identity_key TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  email_normalized TEXT,
  email TEXT,
  phone TEXT,
  address_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX csm_ops_csm_master_donors_email_idx ON csm_ops_csm_master_donors (email_normalized);

CREATE TABLE csm_ops_csm_distribution_outbox (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  source_record_id TEXT NOT NULL REFERENCES csm_ops_paypal_transactions(id),
  source_transaction_id TEXT NOT NULL,
  source_event_code TEXT NOT NULL,
  source_revision INTEGER NOT NULL CHECK (source_revision > 0),
  destination TEXT NOT NULL CHECK (destination IN ('HopeSojourns', 'JoshBeyondBorders')),
  direction TEXT NOT NULL CHECK (direction IN ('received', 'sent')),
  display_name TEXT NOT NULL,
  master_donor_id TEXT REFERENCES csm_ops_csm_master_donors(id),
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'received', 'pending', 'needs_match', 'approved', 'denied', 'failed')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  last_error TEXT,
  recipient_inbox_id TEXT,
  recipient_record_id TEXT,
  decision_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((direction = 'received' AND master_donor_id IS NOT NULL) OR (direction = 'sent' AND master_donor_id IS NULL)),
  UNIQUE (source_record_id, destination, source_revision)
);

CREATE INDEX csm_ops_csm_distribution_outbox_status_idx ON csm_ops_csm_distribution_outbox (status, updated_at DESC);
CREATE INDEX csm_ops_csm_distribution_outbox_source_idx ON csm_ops_csm_distribution_outbox (source_record_id, created_at DESC);

CREATE TABLE csm_ops_csm_distribution_attempts (
  id TEXT PRIMARY KEY,
  outbox_id TEXT NOT NULL REFERENCES csm_ops_csm_distribution_outbox(id),
  attempt_number INTEGER NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('accepted', 'failed')),
  response_status INTEGER,
  response_json TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (outbox_id, attempt_number)
);

CREATE INDEX csm_ops_csm_distribution_attempts_outbox_idx ON csm_ops_csm_distribution_attempts (outbox_id, attempt_number DESC);

CREATE TABLE csm_ops_donation_splits (
 entry_id TEXT PRIMARY KEY REFERENCES csm_ops_paypal_transactions(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL CHECK(revision>0),
 allocations_json TEXT NOT NULL CHECK(json_valid(allocations_json) AND json_type(allocations_json)='array'),
 updated_at TEXT NOT NULL, actor TEXT NOT NULL
);
CREATE TABLE csm_ops_donation_split_history (id INTEGER PRIMARY KEY AUTOINCREMENT,entry_id TEXT NOT NULL,revision INTEGER NOT NULL,allocations_json TEXT NOT NULL,updated_at TEXT NOT NULL,actor TEXT NOT NULL);
CREATE TRIGGER csm_ops_donation_split_validate_insert BEFORE INSERT ON csm_ops_donation_splits
 WHEN json_array_length(NEW.allocations_json)>0 AND (
 json_array_length(NEW.allocations_json) NOT BETWEEN 2 AND 100 OR
 NOT EXISTS(SELECT 1 FROM csm_ops_paypal_transactions WHERE id=NEW.entry_id AND direction='received' AND status='Completed' AND currency='USD' AND gross>0 AND event_code LIKE 'T00%' AND ROUND(gross*100)=(SELECT SUM(json_extract(value,'$.amountCents')) FROM json_each(NEW.allocations_json))) OR
 EXISTS(SELECT 1 FROM json_each(NEW.allocations_json) WHERE json_type(value,'$.amountCents') IS NOT 'integer' OR json_extract(value,'$.amountCents')<=0)
 ) BEGIN SELECT RAISE(ABORT,'Invalid donation split total');
 END;
CREATE TRIGGER csm_ops_donation_split_history_insert AFTER INSERT ON csm_ops_donation_splits BEGIN
 INSERT INTO csm_ops_donation_split_history(entry_id,revision,allocations_json,updated_at,actor) VALUES(NEW.entry_id,NEW.revision,NEW.allocations_json,NEW.updated_at,NEW.actor);
 END;
CREATE TRIGGER csm_ops_donation_split_validate_update BEFORE UPDATE ON csm_ops_donation_splits
 WHEN json_array_length(NEW.allocations_json)>0 AND (
 json_array_length(NEW.allocations_json) NOT BETWEEN 2 AND 100 OR
 NOT EXISTS(SELECT 1 FROM csm_ops_paypal_transactions WHERE id=NEW.entry_id AND direction='received' AND status='Completed' AND currency='USD' AND gross>0 AND event_code LIKE 'T00%' AND ROUND(gross*100)=(SELECT SUM(json_extract(value,'$.amountCents')) FROM json_each(NEW.allocations_json))) OR
 EXISTS(SELECT 1 FROM json_each(NEW.allocations_json) WHERE json_type(value,'$.amountCents') IS NOT 'integer' OR json_extract(value,'$.amountCents')<=0)
 ) BEGIN SELECT RAISE(ABORT,'Invalid donation split total');
 END;
CREATE TRIGGER csm_ops_donation_split_history_update AFTER UPDATE ON csm_ops_donation_splits BEGIN
 INSERT INTO csm_ops_donation_split_history(entry_id,revision,allocations_json,updated_at,actor) VALUES(NEW.entry_id,NEW.revision,NEW.allocations_json,NEW.updated_at,NEW.actor);
 END;
CREATE TRIGGER csm_ops_donation_split_protect_parent BEFORE UPDATE ON csm_ops_paypal_transactions
 WHEN EXISTS(SELECT 1 FROM csm_ops_donation_splits WHERE entry_id=OLD.id AND json_array_length(allocations_json)>0)
 AND (NOT (NEW.direction='received') OR ROUND(NEW.gross*100) != (SELECT SUM(json_extract(value,'$.amountCents')) FROM csm_ops_donation_splits,json_each(allocations_json) WHERE entry_id=OLD.id)) BEGIN SELECT RAISE(ABORT,'Undo donor split before changing its total or type');
 END;

CREATE TABLE csm_ops_donation_split_guards(value INTEGER CHECK(value=1));
CREATE TRIGGER csm_ops_donation_split_lock_insert BEFORE INSERT ON csm_ops_donation_splits WHEN EXISTS(SELECT 1 FROM csm_ops_csm_distribution_outbox WHERE source_record_id=NEW.entry_id) BEGIN SELECT RAISE(ABORT,'Edit transferred donation in HS'); END;
CREATE TRIGGER csm_ops_donation_split_lock_update BEFORE UPDATE ON csm_ops_donation_splits WHEN EXISTS(SELECT 1 FROM csm_ops_csm_distribution_outbox WHERE source_record_id=NEW.entry_id) BEGIN SELECT RAISE(ABORT,'Edit transferred donation in HS'); END;
CREATE TRIGGER csm_ops_donation_split_delivery_snapshot BEFORE INSERT ON csm_ops_csm_distribution_outbox WHEN COALESCE(json_extract(NEW.payload_json,'$.donorSplitRevision'),0) != COALESCE((SELECT revision FROM csm_ops_donation_splits WHERE entry_id=NEW.source_record_id),0) BEGIN SELECT RAISE(ABORT,'Donor allocations changed - retry delivery'); END;

-- End legacy unattributed sessions before shared account activation. Financial
-- ownership stays 'primary' and no finance tables or records are changed.
DELETE FROM csm_ops_admin_sessions;
CREATE TABLE csm_ops_shared_account_activity (
 id TEXT PRIMARY KEY,actor_user_id TEXT NOT NULL,portal TEXT NOT NULL DEFAULT 'csm',
 method TEXT NOT NULL,path TEXT NOT NULL,response_status INTEGER NOT NULL,created_at TEXT NOT NULL
);
CREATE INDEX csm_ops_shared_activity_actor ON csm_ops_shared_account_activity(actor_user_id,created_at);

CREATE TABLE csm_ops_personal_gifts (
 id TEXT PRIMARY KEY, donor_id TEXT NOT NULL, donor_json TEXT NOT NULL,
 received_by TEXT NOT NULL, method TEXT NOT NULL CHECK(method IN ('Personal Venmo','Personal Zelle','Personal PayPal')),
 gift_date TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 reference TEXT NOT NULL, designation TEXT NOT NULL DEFAULT 'Hope Sojourns', note TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1, voided INTEGER NOT NULL DEFAULT 0,
 payload_json TEXT, delivery_status TEXT NOT NULL DEFAULT 'not_sent',
 request_json TEXT NOT NULL, created_at TEXT NOT NULL, actor TEXT NOT NULL,
 UNIQUE(method,received_by,reference)
);
CREATE TABLE csm_ops_personal_gift_movements (
 id TEXT PRIMARY KEY, gift_id TEXT NOT NULL REFERENCES csm_ops_personal_gifts(id),
 kind TEXT NOT NULL CHECK(kind IN ('transfer','expense','fee')),
 movement_date TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 reference TEXT NOT NULL, description TEXT NOT NULL, cleared_date TEXT,
 reversed INTEGER NOT NULL DEFAULT 0, request_json TEXT NOT NULL,
 created_at TEXT NOT NULL, actor TEXT NOT NULL
);
CREATE TABLE csm_ops_personal_gift_files (
 id TEXT PRIMARY KEY, gift_id TEXT NOT NULL REFERENCES csm_ops_personal_gifts(id),
 object_key TEXT NOT NULL, file_name TEXT NOT NULL, media_type TEXT NOT NULL,
 size_bytes INTEGER NOT NULL, created_at TEXT NOT NULL, actor TEXT NOT NULL
);
CREATE TABLE csm_ops_personal_gift_history (
 id TEXT PRIMARY KEY,gift_id TEXT NOT NULL REFERENCES csm_ops_personal_gifts(id),
 action TEXT NOT NULL,details_json TEXT NOT NULL,actor TEXT NOT NULL,created_at TEXT NOT NULL
);
CREATE TABLE csm_ops_personal_gift_guards(value INTEGER CHECK(value=1));
CREATE TRIGGER csm_ops_personal_gift_limit BEFORE INSERT ON csm_ops_personal_gift_movements WHEN
 NOT EXISTS(SELECT 1 FROM csm_ops_personal_gifts WHERE id=NEW.gift_id AND voided=0 AND payload_json IS NULL)
 OR NEW.amount_cents+(SELECT COALESCE(SUM(amount_cents),0) FROM csm_ops_personal_gift_movements WHERE gift_id=NEW.gift_id AND reversed=0)>(SELECT amount_cents FROM csm_ops_personal_gifts WHERE id=NEW.gift_id)
 BEGIN SELECT RAISE(ABORT,'Gift changed or movement exceeds funds held'); END;
CREATE INDEX csm_ops_personal_gift_movements_gift ON csm_ops_personal_gift_movements(gift_id);
