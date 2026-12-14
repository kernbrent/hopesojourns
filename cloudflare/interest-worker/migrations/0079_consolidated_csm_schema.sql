-- Isolated CSM schemas, adapted from the CSM application on 2026-12-14.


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



CREATE TABLE csm_books_admin_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  user_agent_hash TEXT
);

CREATE INDEX csm_books_admin_sessions_expiry_idx ON csm_books_admin_sessions (expires_at);

CREATE TABLE csm_books_admin_login_attempts (
  key_hash TEXT PRIMARY KEY,
  failure_count INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL,
  blocked_until TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX csm_books_admin_login_attempts_updated_idx ON csm_books_admin_login_attempts (updated_at);

CREATE TABLE csm_books_admin_credentials (
  id TEXT PRIMARY KEY CHECK (id = 'primary'),
  algorithm TEXT NOT NULL CHECK (algorithm = 'PBKDF2-SHA256'),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  iterations INTEGER NOT NULL CHECK (iterations BETWEEN 100000 AND 1000000),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_books_audit_events (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  metadata_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX csm_books_audit_events_created_idx ON csm_books_audit_events (created_at DESC);

CREATE TABLE csm_books_app_settings (
  owner_id TEXT PRIMARY KEY CHECK (owner_id = 'primary'),
  business_name TEXT NOT NULL DEFAULT 'Christian Steps Ministries' CHECK (length(trim(business_name)) BETWEEN 1 AND 180),
  default_tax_year INTEGER NOT NULL CHECK (default_tax_year BETWEEN 2000 AND 2100),
  currency_code TEXT NOT NULL DEFAULT 'USD' CHECK (length(currency_code) = 3),
  mileage_rate REAL NOT NULL DEFAULT 0 CHECK (mileage_rate >= 0),
  contact_email TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_books_categories (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  tax_line TEXT,
  color TEXT NOT NULL DEFAULT '#0d4b73' CHECK (length(color) = 7 AND substr(color, 1, 1) = '#' AND substr(color, 2) NOT GLOB '*[^0-9A-Fa-f]*'),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_books_clients (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  company TEXT,
  email TEXT,
  phone TEXT,
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_books_projects (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  client_id TEXT NOT NULL REFERENCES csm_books_clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  description TEXT,
  start_date TEXT,
  end_date TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE csm_books_expenses (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  expense_date TEXT NOT NULL,
  vendor TEXT NOT NULL CHECK (length(trim(vendor)) BETWEEN 1 AND 180),
  amount REAL NOT NULL CHECK (amount > 0),
  program TEXT NOT NULL DEFAULT 'ChristianSteps' CHECK (program IN ('ChristianSteps', 'HopeSojourns', 'Shared')),
  category_id TEXT REFERENCES csm_books_categories(id) ON DELETE RESTRICT,
  description TEXT,
  business_purpose TEXT,
  payment_method TEXT,
  client_id TEXT REFERENCES csm_books_clients(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  tax_year INTEGER NOT NULL CHECK (tax_year BETWEEN 2000 AND 2100),
  reimbursable INTEGER NOT NULL DEFAULT 0 CHECK (reimbursable IN (0, 1)),
  reimbursed INTEGER NOT NULL DEFAULT 0 CHECK (reimbursed IN (0, 1)),
  deductibility_percent REAL NOT NULL DEFAULT 100 CHECK (deductibility_percent BETWEEN 0 AND 100),
  record_status TEXT NOT NULL DEFAULT 'included' CHECK (record_status IN ('included', 'excluded', 'needs_review')),
  cpa_review INTEGER NOT NULL DEFAULT 0 CHECK (cpa_review IN (0, 1)),
  cpa_notes TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (reimbursed = 0 OR reimbursable = 1),
  CHECK (project_id IS NULL OR client_id IS NOT NULL)
);

CREATE TABLE csm_books_income (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  income_date TEXT NOT NULL,
  client_id TEXT REFERENCES csm_books_clients(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  payer_name TEXT NOT NULL CHECK (length(trim(payer_name)) BETWEEN 1 AND 180),
  invoice_number TEXT,
  invoice_date TEXT,
  due_date TEXT,
  amount REAL NOT NULL CHECK (amount > 0),
  program TEXT NOT NULL DEFAULT 'ChristianSteps' CHECK (program IN ('ChristianSteps', 'HopeSojourns', 'Shared')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'partial', 'paid', 'overdue', 'void')),
  description TEXT,
  payment_method TEXT,
  tax_year INTEGER NOT NULL CHECK (tax_year BETWEEN 2000 AND 2100),
  record_status TEXT NOT NULL DEFAULT 'included' CHECK (record_status IN ('included', 'excluded', 'needs_review')),
  cpa_review INTEGER NOT NULL DEFAULT 0 CHECK (cpa_review IN (0, 1)),
  cpa_notes TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (due_date IS NULL OR invoice_date IS NULL OR due_date >= invoice_date),
  CHECK (project_id IS NULL OR client_id IS NOT NULL)
);

CREATE TABLE csm_books_income_payments (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  income_id TEXT NOT NULL REFERENCES csm_books_income(id) ON DELETE CASCADE,
  payment_date TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  payment_method TEXT,
  reference_number TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_books_mileage_entries (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  mileage_date TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (length(trim(origin)) BETWEEN 1 AND 240),
  destination TEXT NOT NULL CHECK (length(trim(destination)) BETWEEN 1 AND 240),
  business_purpose TEXT NOT NULL CHECK (length(trim(business_purpose)) BETWEEN 1 AND 500),
  miles REAL NOT NULL CHECK (miles > 0),
  program TEXT NOT NULL DEFAULT 'ChristianSteps' CHECK (program IN ('ChristianSteps', 'HopeSojourns', 'Shared')),
  client_id TEXT REFERENCES csm_books_clients(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  tax_year INTEGER NOT NULL CHECK (tax_year BETWEEN 2000 AND 2100),
  record_status TEXT NOT NULL DEFAULT 'included' CHECK (record_status IN ('included', 'excluded', 'needs_review')),
  cpa_review INTEGER NOT NULL DEFAULT 0 CHECK (cpa_review IN (0, 1)),
  cpa_notes TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (project_id IS NULL OR client_id IS NOT NULL)
);

CREATE TABLE csm_books_attachments (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  record_type TEXT NOT NULL CHECK (record_type IN ('expense', 'income')),
  expense_id TEXT REFERENCES csm_books_expenses(id) ON DELETE CASCADE,
  income_id TEXT REFERENCES csm_books_income(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL CHECK (length(trim(file_name)) BETWEEN 1 AND 240),
  mime_type TEXT,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at TEXT NOT NULL,
  CHECK (
    (record_type = 'expense' AND expense_id IS NOT NULL AND income_id IS NULL)
    OR (record_type = 'income' AND income_id IS NOT NULL AND expense_id IS NULL)
  )
);

CREATE INDEX csm_books_expenses_date_idx ON csm_books_expenses (expense_date DESC);
CREATE INDEX csm_books_expenses_vendor_amount_idx ON csm_books_expenses (lower(vendor), expense_date, amount);
CREATE INDEX csm_books_expenses_category_idx ON csm_books_expenses (category_id, expense_date DESC);
CREATE INDEX csm_books_income_date_idx ON csm_books_income (income_date DESC);
CREATE INDEX csm_books_income_invoice_idx ON csm_books_income (invoice_number) WHERE invoice_number IS NOT NULL;
CREATE INDEX csm_books_income_client_idx ON csm_books_income (client_id, income_date DESC);
CREATE INDEX csm_books_income_payments_income_idx ON csm_books_income_payments (income_id, payment_date DESC);
CREATE INDEX csm_books_mileage_date_idx ON csm_books_mileage_entries (mileage_date DESC);
CREATE INDEX csm_books_clients_name_idx ON csm_books_clients (lower(name));
CREATE UNIQUE INDEX csm_books_categories_name_lower_idx ON csm_books_categories (lower(name));
CREATE UNIQUE INDEX csm_books_projects_client_name_lower_idx ON csm_books_projects (client_id, lower(name));
CREATE INDEX csm_books_projects_client_idx ON csm_books_projects (client_id);
CREATE INDEX csm_books_attachments_record_idx ON csm_books_attachments (record_type, expense_id, income_id);

CREATE TRIGGER csm_books_income_payments_insert_status
AFTER INSERT ON csm_books_income_payments
BEGIN
  UPDATE csm_books_income
  SET payment_status = CASE
        WHEN payment_status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) <= 0 THEN 'unpaid'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) < amount THEN 'partial'
        ELSE 'paid'
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = NEW.income_id;
END;

CREATE TRIGGER csm_books_income_payments_update_status
AFTER UPDATE ON csm_books_income_payments
BEGIN
  UPDATE csm_books_income
  SET payment_status = CASE
        WHEN payment_status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) <= 0 THEN 'unpaid'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) < amount THEN 'partial'
        ELSE 'paid'
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = OLD.income_id;
  UPDATE csm_books_income
  SET payment_status = CASE
        WHEN payment_status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) <= 0 THEN 'unpaid'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) < amount THEN 'partial'
        ELSE 'paid'
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = NEW.income_id;
END;

CREATE TRIGGER csm_books_income_payments_delete_status
AFTER DELETE ON csm_books_income_payments
BEGIN
  UPDATE csm_books_income
  SET payment_status = CASE
        WHEN payment_status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) <= 0 THEN 'unpaid'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) < amount THEN 'partial'
        ELSE 'paid'
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = OLD.income_id;
END;

CREATE TRIGGER csm_books_income_amount_update_status
AFTER UPDATE OF amount ON csm_books_income
WHEN NEW.payment_status <> 'void'
BEGIN
  UPDATE csm_books_income
  SET payment_status = CASE
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.id) <= 0 THEN 'unpaid'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.id) < NEW.amount THEN 'partial'
        ELSE 'paid'
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = NEW.id;
END;

INSERT INTO csm_books_app_settings (
  owner_id, business_name, default_tax_year, currency_code, mileage_rate, contact_email, created_at, updated_at
) VALUES (
  'primary', 'Christian Steps Ministries', 2026, 'USD', 0, 'christianstepsministries@gmail.com',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
);

INSERT INTO csm_books_categories (id, name, tax_line, color, is_active, sort_order, created_at, updated_at) VALUES
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0101', 'Tolls', 'Car and truck expenses', '#6d5b8c', 1, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0102', 'Business Meals & Coffee', 'Meals', '#9a6817', 1, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0103', 'Office Supplies', 'Office expense', '#0d4b73', 1, 2, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0104', 'Travel - Airfare', 'Travel', '#26735b', 1, 3, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0105', 'Travel - Lodging', 'Travel', '#26735b', 1, 4, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0106', 'Travel - Rental Car', 'Travel', '#26735b', 1, 5, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0107', 'Travel - Meals', 'Meals', '#9a6817', 1, 6, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0108', 'Parking & Local Transportation', 'Car and truck expenses', '#6d5b8c', 1, 7, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0109', 'Software & Subscriptions', 'Other business expenses', '#17699a', 1, 8, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0110', 'Professional Services', 'Legal and professional services', '#0d4b73', 1, 9, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0111', 'Marketing & Advertising', 'Advertising', '#a04444', 1, 10, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('7ee32db8-9531-4dc9-a501-3ce65fbd0112', 'Other Business Expense', 'Other business expenses', '#667783', 1, 11, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));



CREATE TABLE csm_books_trip_templates (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  origin TEXT NOT NULL CHECK (length(trim(origin)) BETWEEN 1 AND 240),
  destination TEXT NOT NULL CHECK (length(trim(destination)) BETWEEN 1 AND 240),
  business_purpose TEXT NOT NULL CHECK (length(trim(business_purpose)) BETWEEN 1 AND 500),
  miles REAL NOT NULL CHECK (miles > 0),
  program TEXT NOT NULL DEFAULT 'ChristianSteps' CHECK (program IN ('ChristianSteps', 'HopeSojourns', 'Shared')),
  toll_amount REAL NOT NULL DEFAULT 0 CHECK (toll_amount >= 0),
  toll_vendor TEXT,
  payment_method TEXT,
  client_id TEXT REFERENCES csm_books_clients(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (project_id IS NULL OR client_id IS NOT NULL)
);

CREATE UNIQUE INDEX csm_books_trip_templates_name_lower_idx ON csm_books_trip_templates (lower(name));
CREATE INDEX csm_books_trip_templates_client_idx ON csm_books_trip_templates (client_id, project_id);

ALTER TABLE csm_books_mileage_entries ADD COLUMN trip_batch_id TEXT;
ALTER TABLE csm_books_mileage_entries ADD COLUMN trip_template_id TEXT REFERENCES csm_books_trip_templates(id) ON DELETE SET NULL;
ALTER TABLE csm_books_expenses ADD COLUMN trip_batch_id TEXT;
ALTER TABLE csm_books_expenses ADD COLUMN trip_template_id TEXT REFERENCES csm_books_trip_templates(id) ON DELETE SET NULL;

CREATE INDEX csm_books_mileage_trip_batch_idx ON csm_books_mileage_entries (trip_batch_id);
CREATE INDEX csm_books_expenses_trip_batch_idx ON csm_books_expenses (trip_batch_id);



CREATE TABLE csm_books_mileage_rates (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  effective_from TEXT NOT NULL CHECK (length(effective_from) = 10),
  effective_to TEXT NOT NULL CHECK (length(effective_to) = 10),
  rate_per_mile REAL NOT NULL CHECK (rate_per_mile >= 0 AND rate_per_mile <= 100),
  label TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (effective_to >= effective_from)
);

CREATE INDEX csm_books_mileage_rates_range_idx
  ON csm_books_mileage_rates (effective_from, effective_to);
CREATE INDEX csm_books_mileage_rates_lookup_idx
  ON csm_books_mileage_rates (is_active, effective_from, effective_to);

CREATE TRIGGER csm_books_mileage_rates_no_overlap_insert
BEFORE INSERT ON csm_books_mileage_rates
WHEN NEW.is_active = 1 AND EXISTS (
  SELECT 1 FROM csm_books_mileage_rates
  WHERE is_active = 1
    AND NOT (effective_to < NEW.effective_from OR effective_from > NEW.effective_to)
)
BEGIN
  SELECT RAISE(ABORT, 'MILEAGE_RATE_OVERLAP');
END;

CREATE TRIGGER csm_books_mileage_rates_no_overlap_update
BEFORE UPDATE OF effective_from, effective_to, is_active ON csm_books_mileage_rates
WHEN NEW.is_active = 1 AND EXISTS (
  SELECT 1 FROM csm_books_mileage_rates
  WHERE id <> NEW.id
    AND is_active = 1
    AND NOT (effective_to < NEW.effective_from OR effective_from > NEW.effective_to)
)
BEGIN
  SELECT RAISE(ABORT, 'MILEAGE_RATE_OVERLAP');
END;

INSERT INTO csm_books_mileage_rates (
  id, effective_from, effective_to, rate_per_mile, label, is_active, created_at, updated_at
) VALUES
  (
    'e2bb8715-5cc3-45fd-94d2-f48715625701',
    '2026-01-01', '2026-06-30', 0.725,
    'IRS business rate - Jan through Jun 2026', 1,
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  ),
  (
    'e2bb8715-5cc3-45fd-94d2-f48715625702',
    '2026-07-01', '2026-12-31', 0.76,
    'IRS business rate - Jul through Dec 2026', 1,
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  );

UPDATE csm_books_app_settings
SET mileage_rate = 0.76,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE owner_id = 'primary';



CREATE TABLE csm_books_client_artifacts (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  client_id TEXT REFERENCES csm_books_clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  linked_invoice_id TEXT REFERENCES csm_books_invoices(id) ON DELETE SET NULL,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('contract', 'mou', 'logo', 'invoice', 'signature', 'other')),
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 240),
  storage_path TEXT UNIQUE,
  file_name TEXT,
  mime_type TEXT,
  size_bytes INTEGER CHECK (size_bytes IS NULL OR size_bytes > 0),
  source_url TEXT,
  notes TEXT,
  is_current INTEGER NOT NULL DEFAULT 1 CHECK (is_current IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (storage_path IS NOT NULL OR source_url IS NOT NULL)
);

CREATE TABLE csm_books_invoice_profiles (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  client_id TEXT NOT NULL REFERENCES csm_books_clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  contract_name TEXT NOT NULL CHECK (length(trim(contract_name)) BETWEEN 1 AND 240),
  summary_template TEXT,
  payment_terms TEXT,
  payment_instructions TEXT,
  purchase_order TEXT,
  include_client_logo INTEGER NOT NULL DEFAULT 0 CHECK (include_client_logo IN (0, 1)),
  client_logo_artifact_id TEXT REFERENCES csm_books_client_artifacts(id) ON DELETE SET NULL,
  summary_source_artifact_id TEXT REFERENCES csm_books_client_artifacts(id) ON DELETE SET NULL,
  items_json TEXT NOT NULL CHECK (json_valid(items_json)),
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE csm_books_invoices (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  client_id TEXT NOT NULL REFERENCES csm_books_clients(id) ON DELETE RESTRICT,
  project_id TEXT REFERENCES csm_books_projects(id) ON DELETE SET NULL,
  profile_id TEXT REFERENCES csm_books_invoice_profiles(id) ON DELETE SET NULL,
  income_id TEXT NOT NULL UNIQUE REFERENCES csm_books_income(id) ON DELETE RESTRICT,
  invoice_number TEXT NOT NULL CHECK (length(trim(invoice_number)) BETWEEN 1 AND 100),
  created_date TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  due_date TEXT,
  contract_name TEXT NOT NULL CHECK (length(trim(contract_name)) BETWEEN 1 AND 240),
  purchase_order TEXT,
  summary TEXT,
  payment_terms TEXT,
  payment_instructions TEXT,
  include_client_logo INTEGER NOT NULL DEFAULT 0 CHECK (include_client_logo IN (0, 1)),
  client_logo_artifact_id TEXT REFERENCES csm_books_client_artifacts(id) ON DELETE SET NULL,
  summary_source_artifact_id TEXT REFERENCES csm_books_client_artifacts(id) ON DELETE SET NULL,
  total_amount REAL NOT NULL CHECK (total_amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'paid', 'overdue', 'void')),
  local_folder_name TEXT,
  notes TEXT,
  sent_at TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (period_end >= period_start),
  CHECK (due_date IS NULL OR due_date >= created_date)
);

CREATE TABLE csm_books_invoice_items (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'primary' CHECK (owner_id = 'primary'),
  invoice_id TEXT NOT NULL REFERENCES csm_books_invoices(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  billing_type TEXT NOT NULL CHECK (billing_type IN ('fixed', 'hourly')),
  cadence TEXT CHECK (cadence IS NULL OR cadence IN ('one_time', 'weekly', 'monthly')),
  work_type TEXT NOT NULL CHECK (length(trim(work_type)) BETWEEN 1 AND 240),
  description TEXT,
  quantity REAL NOT NULL CHECK (quantity > 0),
  unit_rate REAL NOT NULL CHECK (unit_rate >= 0),
  line_total REAL NOT NULL CHECK (line_total >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((billing_type = 'hourly' AND cadence IS NULL) OR (billing_type = 'fixed' AND cadence IS NOT NULL))
);

CREATE UNIQUE INDEX csm_books_invoice_profiles_client_name_lower_idx
  ON csm_books_invoice_profiles (client_id, lower(name));
CREATE UNIQUE INDEX csm_books_invoices_number_lower_idx ON csm_books_invoices (lower(invoice_number));
CREATE INDEX csm_books_invoices_client_created_idx ON csm_books_invoices (client_id, created_date DESC);
CREATE INDEX csm_books_invoices_income_idx ON csm_books_invoices (income_id);
CREATE INDEX csm_books_invoice_items_invoice_sort_idx ON csm_books_invoice_items (invoice_id, sort_order);
CREATE INDEX csm_books_client_artifacts_client_type_idx ON csm_books_client_artifacts (client_id, artifact_type, created_at DESC);
CREATE INDEX csm_books_client_artifacts_invoice_idx ON csm_books_client_artifacts (linked_invoice_id, created_at DESC);

CREATE TRIGGER csm_books_invoice_payment_insert_status
AFTER INSERT ON csm_books_income_payments
BEGIN
  UPDATE csm_books_invoices
  SET status = CASE
        WHEN status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) <= 0
          THEN CASE WHEN due_date IS NOT NULL AND due_date < date('now') THEN 'overdue' ELSE 'pending' END
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) < total_amount THEN 'partial'
        ELSE 'paid'
      END,
      paid_at = CASE
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) >= total_amount
          THEN COALESCE(paid_at, NEW.payment_date || 'T12:00:00.000Z')
        ELSE NULL
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE income_id = NEW.income_id;
END;

CREATE TRIGGER csm_books_invoice_payment_update_status
AFTER UPDATE ON csm_books_income_payments
BEGIN
  UPDATE csm_books_invoices
  SET status = CASE
        WHEN status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) <= 0
          THEN CASE WHEN due_date IS NOT NULL AND due_date < date('now') THEN 'overdue' ELSE 'pending' END
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) < total_amount THEN 'partial'
        ELSE 'paid'
      END,
      paid_at = CASE
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) >= total_amount
          THEN COALESCE(paid_at, OLD.payment_date || 'T12:00:00.000Z')
        ELSE NULL
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE income_id = OLD.income_id;

  UPDATE csm_books_invoices
  SET status = CASE
        WHEN status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) <= 0
          THEN CASE WHEN due_date IS NOT NULL AND due_date < date('now') THEN 'overdue' ELSE 'pending' END
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) < total_amount THEN 'partial'
        ELSE 'paid'
      END,
      paid_at = CASE
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = NEW.income_id) >= total_amount
          THEN COALESCE(paid_at, NEW.payment_date || 'T12:00:00.000Z')
        ELSE NULL
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE income_id = NEW.income_id;
END;

CREATE TRIGGER csm_books_invoice_payment_delete_status
AFTER DELETE ON csm_books_income_payments
BEGIN
  UPDATE csm_books_invoices
  SET status = CASE
        WHEN status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) <= 0
          THEN CASE WHEN due_date IS NOT NULL AND due_date < date('now') THEN 'overdue' ELSE 'pending' END
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) < total_amount THEN 'partial'
        ELSE 'paid'
      END,
      paid_at = CASE
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM csm_books_income_payments WHERE income_id = OLD.income_id) >= total_amount
          THEN paid_at
        ELSE NULL
      END,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE income_id = OLD.income_id;
END;

ALTER TABLE csm_books_invoice_profiles
ADD COLUMN local_folder_name TEXT
CHECK (
  local_folder_name IS NULL
  OR length(trim(local_folder_name)) BETWEEN 1 AND 240
);



-- A read-only accounting projection of the existing CSM PayPal source data.
-- There are deliberately no foreign keys to the operational database because
-- the ledger has its own D1 database and may never mutate PayPal or outbox rows.
CREATE TABLE csm_books_paypal_ledger_activity (
  id TEXT PRIMARY KEY,
  source_record_id TEXT NOT NULL UNIQUE,
  transaction_id TEXT NOT NULL,
  reference_transaction_id TEXT,
  event_code TEXT NOT NULL,
  transaction_date TEXT NOT NULL,
  status TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('received', 'sent')),
  currency TEXT NOT NULL,
  gross REAL NOT NULL,
  fee REAL NOT NULL,
  net REAL NOT NULL,
  display_name TEXT NOT NULL,
  counterparty_email TEXT,
  item_title TEXT,
  item_id TEXT,
  program TEXT NOT NULL CHECK (program IN ('ChristianSteps', 'HopeSojourns', 'JoshBeyondBorders', 'Unassigned')),
  accounting_class TEXT NOT NULL CHECK (accounting_class IN ('contribution', 'agency_receipt', 'agency_disbursement', 'internal_transfer', 'unassigned')),
  distribution_status TEXT,
  distribution_destination TEXT,
  source_first_seen_at TEXT NOT NULL,
  source_last_seen_at TEXT NOT NULL,
  imported_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (transaction_id, event_code)
);

CREATE INDEX csm_books_paypal_ledger_activity_date_idx ON csm_books_paypal_ledger_activity (transaction_date DESC);
CREATE INDEX csm_books_paypal_ledger_activity_program_idx ON csm_books_paypal_ledger_activity (program, transaction_date DESC);
CREATE INDEX csm_books_paypal_ledger_activity_class_idx ON csm_books_paypal_ledger_activity (accounting_class, transaction_date DESC);

CREATE TABLE csm_books_ledger_sync_state (
  id TEXT PRIMARY KEY CHECK (id = 'paypal'),
  last_success_at TEXT,
  records_seen INTEGER NOT NULL DEFAULT 0,
  records_inserted INTEGER NOT NULL DEFAULT 0,
  records_updated INTEGER NOT NULL DEFAULT 0,
  last_error TEXT
);



ALTER TABLE csm_books_invoice_profiles
  ADD COLUMN program TEXT NOT NULL DEFAULT 'HopeSojourns'
  CHECK (program IN ('ChristianSteps', 'HopeSojourns'));

ALTER TABLE csm_books_invoices
  ADD COLUMN program TEXT NOT NULL DEFAULT 'HopeSojourns'
  CHECK (program IN ('ChristianSteps', 'HopeSojourns'));



INSERT OR IGNORE INTO csm_books_categories (
  id,
  owner_id,
  name,
  tax_line,
  color,
  is_active,
  sort_order,
  created_at,
  updated_at
) VALUES (
  '7ee32db8-9531-4dc9-a501-3ce65fbd0113',
  'primary',
  'Scholarship',
  'Scholarships and grants',
  '#26735b',
  1,
  12,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
);

UPDATE csm_books_categories
SET is_active = 1,
    tax_line = CASE
      WHEN trim(COALESCE(tax_line, '')) = '' THEN 'Scholarships and grants'
      ELSE tax_line
    END,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE lower(name) = 'scholarship';

ALTER TABLE csm_books_income ADD COLUMN income_kind TEXT NOT NULL DEFAULT 'other' CHECK (income_kind IN ('other', 'donation', 'earned'));
ALTER TABLE csm_books_income ADD COLUMN donor_email TEXT;
ALTER TABLE csm_books_income ADD COLUMN hs_payload_json TEXT;
ALTER TABLE csm_books_income ADD COLUMN hs_delivery_status TEXT CHECK (hs_delivery_status IS NULL OR hs_delivery_status IN ('queued', 'pending', 'needs_match', 'approved', 'denied', 'failed'));
ALTER TABLE csm_books_income ADD COLUMN hs_inbox_id TEXT;
ALTER TABLE csm_books_income ADD COLUMN hs_record_id TEXT;
ALTER TABLE csm_books_income ADD COLUMN hs_delivery_error TEXT;
ALTER TABLE csm_books_income ADD COLUMN hs_sent_at TEXT;
CREATE INDEX csm_books_income_hs_delivery_status_idx ON csm_books_income (hs_delivery_status, updated_at DESC);

ALTER TABLE csm_books_income ADD COLUMN guided_gift_request_json TEXT;
-- Check numbers are scoped to the donor: two donors may use the same check number.
CREATE UNIQUE INDEX csm_books_guided_gift_reference_idx ON csm_books_income(
 lower(payer_name),lower(COALESCE(donor_email,'')),payment_method,
 json_extract(guided_gift_request_json,'$.reference')
) WHERE guided_gift_request_json IS NOT NULL AND json_extract(guided_gift_request_json,'$.reference')<>'';

CREATE TABLE csm_books_checking_balance_snapshots (
 id TEXT PRIMARY KEY,
 revision INTEGER NOT NULL UNIQUE CHECK(revision>0),
 as_of_date TEXT NOT NULL,
 total_cents INTEGER NOT NULL CHECK(total_cents>=0),
 csm_cents INTEGER NOT NULL CHECK(csm_cents>=0),
 hs_cents INTEGER NOT NULL CHECK(hs_cents>=0),
 other_cents INTEGER NOT NULL CHECK(other_cents>=0),
 note TEXT NOT NULL DEFAULT '',
 request_json TEXT NOT NULL,
 actor TEXT NOT NULL,
 created_at TEXT NOT NULL,
 CHECK(csm_cents+hs_cents+other_cents<=total_cents)
);
