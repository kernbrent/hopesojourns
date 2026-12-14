-- One shared finance view over the original records, without copying receipts.
CREATE TABLE ministry_finance_programs (
 code TEXT PRIMARY KEY, name TEXT NOT NULL, classification TEXT NOT NULL CHECK(classification IN ('parent','dba','partner','unassigned')), active INTEGER NOT NULL DEFAULT 1
);
INSERT INTO ministry_finance_programs VALUES
 ('CSM','Christian Steps Ministries','parent',1),('HS','Hope Sojourns','dba',1),('JBB','Josh Beyond Borders','partner',1),('UNASSIGNED','Needs ministry assignment','unassigned',1);
CREATE TABLE ministry_finance_assignments (
 entry_key TEXT PRIMARY KEY, program TEXT NOT NULL REFERENCES ministry_finance_programs(code),
 kind TEXT CHECK(kind IN ('receipt','expense','disbursement','transfer','refund')),
 restriction_note TEXT NOT NULL DEFAULT '', reason TEXT NOT NULL DEFAULT '',
 revision INTEGER NOT NULL CHECK(revision>0), created_in TEXT NOT NULL DEFAULT 'source',
 updated_at TEXT NOT NULL, actor TEXT NOT NULL, voided_at TEXT
);
CREATE TABLE ministry_finance_history (
 id TEXT PRIMARY KEY, entry_key TEXT NOT NULL, action TEXT NOT NULL, payload_json TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE ministry_bank_rows (
 id TEXT PRIMARY KEY, account_label TEXT NOT NULL, external_key TEXT NOT NULL UNIQUE,
 transaction_date TEXT NOT NULL, description TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents<>0),
 state TEXT NOT NULL DEFAULT 'review' CHECK(state IN ('review','matched','ignored')),
 source_file TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', revision INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE TABLE ministry_bank_matches (
 bank_id TEXT NOT NULL REFERENCES ministry_bank_rows(id), entry_key TEXT NOT NULL UNIQUE,
 amount_cents INTEGER NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL,
 PRIMARY KEY(bank_id,entry_key)
);
CREATE TABLE ministry_finance_guards(value INTEGER CHECK(value=1));

CREATE VIEW hs_visible_ledger_entries AS SELECT l.* FROM ledger_entries l
 WHERE NOT EXISTS(SELECT 1 FROM ministry_finance_assignments a WHERE a.entry_key='hs:'||l.id AND (a.program<>'HS' OR a.voided_at IS NOT NULL));

CREATE VIEW ministry_finance_core_sources AS
 SELECT 'hs:'||l.id AS entry_key,l.id AS source_id,'HS ledger' AS source_name,
 l.transaction_date AS transaction_date,l.name AS counterparty,l.person_id AS person_id,l.note AS note,l.payment_type AS method,
 CAST(ROUND(ABS(COALESCE(l.gross,l.amount))*100) AS INTEGER) AS gross_cents,
 CAST(ROUND(ABS(COALESCE(l.fee,0))*100) AS INTEGER) AS fee_cents,
 CAST(ROUND(l.amount*100) AS INTEGER) AS net_cents,
 CASE WHEN l.accounting_class='internal_transfer' THEN 'transfer' WHEN l.entry_type='income' THEN 'receipt' ELSE 'expense' END AS default_kind,
 'HS' AS default_program,l.charitable_amount AS charitable_amount,l.check_number AS reference,
 l.trip_id AS trip_id,l.source_type AS source_type,l.created_at AS created_at,
 l.financial_transaction_id AS protected_source
 FROM ledger_entries l
 UNION ALL
 SELECT 'csm-payment:'||p.id,p.id,'CSM income',p.payment_date,i.payer_name,NULL,COALESCE(p.notes,i.description),COALESCE(p.payment_method,i.payment_method,'Other'),
 CAST(ROUND(p.amount*100) AS INTEGER),0,CAST(ROUND(p.amount*100) AS INTEGER),'receipt',
 CASE i.program WHEN 'ChristianSteps' THEN 'CSM' WHEN 'HopeSojourns' THEN 'HS' ELSE 'UNASSIGNED' END,
 CASE WHEN i.income_kind='donation' THEN p.amount ELSE 0 END,p.reference_number,NULL,'csm-income',p.created_at,NULL
 FROM csm_books_income_payments p JOIN csm_books_income i ON i.id=p.income_id
 WHERE i.record_status='included' AND i.payment_status<>'void'
 AND NOT EXISTS(SELECT 1 FROM csm_distribution_inbox b JOIN financial_transactions f ON f.source_inbox_id=b.id WHERE b.source_record_id='ledger-income:'||i.id)
 UNION ALL
 SELECT 'csm-expense:'||e.id,e.id,'CSM expenses',e.expense_date,e.vendor,NULL,COALESCE(e.description,e.notes),COALESCE(e.payment_method,'Other'),
 CAST(ROUND(e.amount*100) AS INTEGER),0,CAST(ROUND(e.amount*100) AS INTEGER),'expense',
 CASE e.program WHEN 'ChristianSteps' THEN 'CSM' WHEN 'HopeSojourns' THEN 'HS' ELSE 'UNASSIGNED' END,0,NULL,NULL,'csm-expense',e.created_at,NULL
 FROM csm_books_expenses e WHERE e.record_status='included'
 UNION ALL
 SELECT 'csm-paypal:'||p.id,p.id,'CSM PayPal',substr(p.transaction_date,1,10),COALESCE(p.counterparty_name,p.counterparty_email,p.transaction_id),NULL,p.item_title,'PayPal',
 CAST(ROUND(ABS(p.gross)*100) AS INTEGER),CAST(ROUND(ABS(p.fee)*100) AS INTEGER),CAST(ROUND(ABS(p.net)*100) AS INTEGER),
 CASE WHEN p.event_code IN ('T0300','T0400','T0401','T0403') THEN 'transfer' WHEN p.direction='received' THEN 'receipt' WHEN COALESCE(p.product_override,p.product_detected)='JoshBeyondBorders' THEN 'disbursement' ELSE 'expense' END,
 CASE COALESCE(p.product_override,p.product_detected) WHEN 'ChristianSteps' THEN 'CSM' WHEN 'HopeSojourns' THEN 'HS' WHEN 'JoshBeyondBorders' THEN 'JBB' ELSE 'UNASSIGNED' END,
 CASE WHEN p.direction='received' AND p.event_code LIKE 'T00%' AND COALESCE(p.product_override,p.product_detected) IN ('ChristianSteps','HopeSojourns') THEN ABS(p.gross) ELSE 0 END,
 p.transaction_id,NULL,'csm-paypal',p.first_seen_at,p.id
 FROM csm_ops_paypal_transactions p WHERE p.currency='USD' AND p.status IN ('S','Completed','COMPLETED')
 AND (p.event_code LIKE 'T00%' OR p.event_code IN ('T0300','T0400','T0401','T0403'))
 AND NOT EXISTS(SELECT 1 FROM csm_distribution_inbox b JOIN financial_transactions f ON f.source_inbox_id=b.id WHERE b.source_record_id=p.id OR (b.source_transaction_id=p.transaction_id AND b.source_event_code=p.event_code));

-- D1 permits at most five terms per compound SELECT. Keep the source groups
-- nested so all six sources remain one logical ledger within that limit.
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

CREATE TRIGGER ministry_bank_protect_hs_update BEFORE UPDATE OF amount,entry_type ON ledger_entries
 WHEN EXISTS(SELECT 1 FROM ministry_bank_matches WHERE entry_key='hs:'||OLD.id) AND (NEW.amount<>OLD.amount OR NEW.entry_type<>OLD.entry_type)
 BEGIN SELECT RAISE(ABORT,'Undo the bank match before changing this transaction amount or direction'); END;
CREATE TRIGGER ministry_bank_protect_hs_delete BEFORE DELETE ON ledger_entries
 WHEN EXISTS(SELECT 1 FROM ministry_bank_matches WHERE entry_key='hs:'||OLD.id)
 BEGIN SELECT RAISE(ABORT,'Undo the bank match before deleting this transaction'); END;
CREATE TRIGGER ministry_bank_protect_csm_payment_update BEFORE UPDATE OF amount ON csm_books_income_payments
 WHEN NEW.amount<>OLD.amount AND EXISTS(SELECT 1 FROM ministry_bank_matches WHERE entry_key='csm-payment:'||OLD.id)
 BEGIN SELECT RAISE(ABORT,'Undo the bank match before changing this payment amount'); END;
CREATE TRIGGER ministry_bank_protect_csm_payment_delete BEFORE DELETE ON csm_books_income_payments
 WHEN EXISTS(SELECT 1 FROM ministry_bank_matches WHERE entry_key='csm-payment:'||OLD.id)
 BEGIN SELECT RAISE(ABORT,'Undo the bank match before deleting this payment'); END;
CREATE TRIGGER ministry_bank_protect_csm_expense_update BEFORE UPDATE OF amount ON csm_books_expenses
 WHEN NEW.amount<>OLD.amount AND EXISTS(SELECT 1 FROM ministry_bank_matches WHERE entry_key='csm-expense:'||OLD.id)
 BEGIN SELECT RAISE(ABORT,'Undo the bank match before changing this expense amount'); END;
CREATE TRIGGER ministry_bank_protect_csm_expense_delete BEFORE DELETE ON csm_books_expenses
 WHEN EXISTS(SELECT 1 FROM ministry_bank_matches WHERE entry_key='csm-expense:'||OLD.id)
 BEGIN SELECT RAISE(ABORT,'Undo the bank match before deleting this expense'); END;

-- HS statements continue to use their existing donor splits, limited to HS gifts.
DROP VIEW donation_gifts;
CREATE VIEW donation_gifts AS
 SELECT l.id,l.person_id,l.transaction_date,l.charitable_amount,l.payment_type,l.budget_category,l.transaction_purpose,l.note,l.trip_id,l.created_at
 FROM hs_visible_ledger_entries l WHERE l.entry_type='income' AND l.charitable_amount>0 AND NOT EXISTS(SELECT 1 FROM donation_splits s WHERE s.entry_id=l.id AND json_array_length(s.allocations_json)>0)
 UNION ALL
 SELECT l.id,json_extract(a.value,'$.personId'),json_extract(a.value,'$.date'),json_extract(a.value,'$.amountCents')/100.0,l.payment_type,l.budget_category,l.transaction_purpose,json_extract(a.value,'$.note'),l.trip_id,l.created_at
 FROM hs_visible_ledger_entries l JOIN donation_splits s ON s.entry_id=l.id JOIN json_each(s.allocations_json) a;
