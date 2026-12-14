import { AdminError, adminJson, readAdminJson } from './security';

type Snapshot = {
  id: string; revision: number; as_of_date: string; total_cents: number;
  csm_cents: number; hs_cents: number; other_cents: number; note: string;
  request_json: string; actor: string; created_at: string;
};
const columns = 'id,revision,as_of_date,total_cents,csm_cents,hs_cents,other_cents,note,actor,created_at';
export async function checkingBalance(env: Env): Promise<Response> {
  const history = await env.LEDGER_DB.prepare(`SELECT ${columns} FROM checking_balance_snapshots ORDER BY revision DESC LIMIT 20`).all<Snapshot>();
  return adminJson({ snapshot: history.results[0] ?? null, history: history.results });
}
function cents(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 99999999999) {
    throw new AdminError(422, 'INVALID_BALANCE', 'Enter valid nonnegative amounts with no more than two decimal places.');
  }
  return value;
}
export async function saveCheckingBalance(request: Request, env: Env, actor: string): Promise<Response> {
  const body = await readAdminJson(request);
  if (typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(body.id)) throw new AdminError(422, 'INVALID_ID', 'Reopen the balance form and try again.');
  const asOfDate = body.asOfDate;
  if (typeof asOfDate !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(asOfDate) || !Number.isFinite(Date.parse(asOfDate + 'T12:00:00Z')) || new Date(asOfDate + 'T12:00:00Z').toISOString().slice(0, 10) !== asOfDate) {
    throw new AdminError(422, 'INVALID_DATE', 'Choose a valid date for the bank balance.');
  }
  const total = cents(body.totalCents), csm = cents(body.csmCents), hs = cents(body.hsCents), other = cents(body.otherCents);
  if (csm + hs + other > total) throw new AdminError(422, 'OVER_ALLOCATED', 'The allocations cannot exceed the shared checking balance.');
  if (body.confirmed !== true) throw new AdminError(422, 'CONFIRM_BALANCE', 'Confirm that you checked the bank balance and its allocations.');
  const revision = body.revision;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) throw new AdminError(422, 'INVALID_REVISION', 'Refresh the dashboard and reopen the balance form.');
  if (typeof body.note !== 'string' || body.note.length > 2000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(body.note)) throw new AdminError(422, 'INVALID_NOTE', 'Use a note of up to 2,000 characters.');
  const data = JSON.stringify({ asOfDate, total, csm, hs, other, note: body.note.trim(), revision });
  const prior = await env.LEDGER_DB.prepare('SELECT request_json FROM checking_balance_snapshots WHERE id=?').bind(body.id).first<{ request_json: string }>();
  if (prior) {
    if (prior.request_json !== data) throw new AdminError(409, 'BALANCE_CHANGED', 'This save reference was already used for a different balance. Reopen the form.');
    return checkingBalance(env);
  }
  const now = new Date().toISOString();
  let results: D1Result[];
  try {
    results = await env.LEDGER_DB.batch([
      env.LEDGER_DB.prepare(`INSERT INTO checking_balance_snapshots(id,revision,as_of_date,total_cents,csm_cents,hs_cents,other_cents,note,request_json,actor,created_at)
        SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE COALESCE((SELECT MAX(revision) FROM checking_balance_snapshots),0)=?`)
        .bind(body.id, revision + 1, asOfDate, total, csm, hs, other, body.note.trim(), data, actor, now, revision),
      env.LEDGER_DB.prepare(`INSERT INTO audit_events(id,entity_type,entity_id,event_type,metadata_json,created_at)
        SELECT ?,'checking_balance',?,'balance_reconciled',?,? WHERE EXISTS(SELECT 1 FROM checking_balance_snapshots WHERE id=?)`)
        .bind(crypto.randomUUID(), body.id, JSON.stringify({ actor, revision: revision + 1 }), now, body.id),
    ]);
  } catch (error) {
    const saved = await env.LEDGER_DB.prepare('SELECT request_json FROM checking_balance_snapshots WHERE id=?').bind(body.id).first<{ request_json: string }>();
    if (saved?.request_json === data) return checkingBalance(env);
    throw error;
  }
  if (!results[0]?.meta.changes) throw new AdminError(409, 'STALE_BALANCE', 'The bank balance changed while this form was open. Refresh the dashboard and review the latest allocations.');
  return checkingBalance(env);
}
