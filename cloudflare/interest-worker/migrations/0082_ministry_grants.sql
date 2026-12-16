CREATE TABLE ministry_grants (
 id TEXT PRIMARY KEY,program TEXT NOT NULL CHECK(program IN('HS','CSM')) REFERENCES ministry_finance_programs(code),
 name TEXT NOT NULL,funder TEXT NOT NULL,contact TEXT NOT NULL DEFAULT '', documents_url TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL CHECK(status IN('draft','submitted','awarded','declined','closed')),
 submitted_date TEXT,award_date TEXT,due_date TEXT,requested_cents INTEGER NOT NULL CHECK(requested_cents>0),
 award_cents INTEGER NOT NULL DEFAULT 0 CHECK(award_cents>=0),notes TEXT NOT NULL DEFAULT '',revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE ministry_grant_receipts (
 grant_id TEXT NOT NULL REFERENCES ministry_grants(id),entry_key TEXT PRIMARY KEY,
 credit_cents INTEGER NOT NULL CHECK(credit_cents>0),recorded_net_cents INTEGER NOT NULL CHECK(recorded_net_cents>0),
 evidence_key TEXT NOT NULL UNIQUE
);
CREATE TRIGGER ministry_grant_credit_limit BEFORE INSERT ON ministry_grant_receipts
BEGIN
 SELECT CASE WHEN NEW.credit_cents + COALESCE((SELECT SUM(credit_cents) FROM ministry_grant_receipts WHERE grant_id=NEW.grant_id),0)
 > (SELECT award_cents FROM ministry_grants WHERE id=NEW.grant_id) THEN RAISE(ABORT,'grant award exceeded') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM ministry_finance_entries e JOIN ministry_grants g ON g.id=NEW.grant_id
 WHERE e.entry_key=NEW.entry_key AND e.program=g.program AND e.kind='receipt' AND g.status='awarded'
 AND e.gross_cents=NEW.credit_cents AND e.net_cents=NEW.recorded_net_cents)
 THEN RAISE(ABORT,'grant receipt changed') END;
END;
CREATE TRIGGER ministry_grant_award_floor BEFORE UPDATE OF award_cents,status ON ministry_grants
WHEN NEW.award_cents < COALESCE((SELECT SUM(credit_cents) FROM ministry_grant_receipts WHERE grant_id=OLD.id),0)
 OR (NEW.status NOT IN('awarded','closed') AND EXISTS(SELECT 1 FROM ministry_grant_receipts WHERE grant_id=OLD.id))
BEGIN SELECT RAISE(ABORT,'grant award below existing credits'); END;

CREATE TRIGGER ministry_grant_keep_assignment BEFORE UPDATE OF program,kind,voided_at ON ministry_finance_assignments
WHEN EXISTS(SELECT 1 FROM ministry_grant_receipts WHERE entry_key=OLD.entry_key)
 AND (NEW.program IS NOT OLD.program OR NEW.kind IS NOT OLD.kind OR NEW.voided_at IS NOT OLD.voided_at)
BEGIN SELECT RAISE(ABORT,'unlink grant payment before changing receipt'); END;
CREATE TRIGGER ministry_grant_keep_ledger_amounts BEFORE UPDATE OF amount,gross,fee,net,entry_type,accounting_class ON ledger_entries
WHEN EXISTS(SELECT 1 FROM ministry_grant_receipts WHERE entry_key='hs:'||OLD.id)
 AND (NEW.amount IS NOT OLD.amount OR NEW.gross IS NOT OLD.gross OR NEW.fee IS NOT OLD.fee OR NEW.net IS NOT OLD.net OR NEW.entry_type IS NOT OLD.entry_type OR NEW.accounting_class IS NOT OLD.accounting_class)
BEGIN SELECT RAISE(ABORT,'unlink grant payment before changing receipt'); END;
CREATE TRIGGER ministry_grant_keep_ledger_before_delete BEFORE DELETE ON ledger_entries
WHEN EXISTS(SELECT 1 FROM ministry_grant_receipts WHERE entry_key='hs:'||OLD.id)
BEGIN SELECT RAISE(ABORT,'unlink grant payment before deleting receipt'); END;
CREATE TRIGGER ministry_grant_keep_csm_payment BEFORE UPDATE OF amount,income_id ON csm_books_income_payments
WHEN EXISTS(SELECT 1 FROM ministry_grant_receipts WHERE entry_key='csm-payment:'||OLD.id)
 AND (NEW.amount IS NOT OLD.amount OR NEW.income_id IS NOT OLD.income_id)
BEGIN SELECT RAISE(ABORT,'unlink grant payment before changing receipt'); END;
CREATE TRIGGER ministry_grant_keep_csm_payment_before_delete BEFORE DELETE ON csm_books_income_payments
WHEN EXISTS(SELECT 1 FROM ministry_grant_receipts WHERE entry_key='csm-payment:'||OLD.id)
BEGIN SELECT RAISE(ABORT,'unlink grant payment before deleting receipt'); END;
CREATE TRIGGER ministry_grant_keep_csm_income BEFORE UPDATE OF program,record_status,payment_status ON csm_books_income
WHEN EXISTS(SELECT 1 FROM csm_books_income_payments p JOIN ministry_grant_receipts r ON r.entry_key='csm-payment:'||p.id WHERE p.income_id=OLD.id)
 AND (NEW.program IS NOT OLD.program OR NEW.record_status IS NOT OLD.record_status OR NEW.payment_status='void')
BEGIN SELECT RAISE(ABORT,'unlink grant payment before changing receipt'); END;
CREATE TRIGGER ministry_grant_keep_csm_income_before_delete BEFORE DELETE ON csm_books_income
WHEN EXISTS(SELECT 1 FROM csm_books_income_payments p JOIN ministry_grant_receipts r ON r.entry_key='csm-payment:'||p.id WHERE p.income_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'unlink grant payment before deleting receipt'); END;
