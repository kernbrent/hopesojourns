import { AdminError, adminJson, readAdminJson } from './security';
import { sendLedgerDonation } from './ledger-donations';

const METHODS = ['Check', 'Cash', 'Bank transfer', 'CSM Zelle', 'CSM Venmo', 'CSM PayPal'] as const;
function text(value: unknown, max: number, required = true): string {
  if (typeof value !== 'string' || /[\u0000-\u001f]/.test(value) || value.trim().length > max || (required && !value.trim())) {
    throw new AdminError(422, 'INVALID_GIFT', 'Complete the gift fields using valid text.');
  }
  return value.normalize('NFKC').trim();
}

export async function createManualGift(request: Request, env: Env, actor: string): Promise<Response> {
  const body = await readAdminJson(request);
  const id = text(body.id, 36);
  if (!/^[a-f0-9-]{36}$/i.test(id)) throw new AdminError(422, 'INVALID_ID', 'Reload the gift form and try again.');
  const firstName = text(body.firstName, 80), lastName = text(body.lastName, 80);
  const email = text(body.email ?? '', 254, false).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new AdminError(422, 'INVALID_EMAIL', 'Enter a valid donor email.');
  const giftDate = text(body.giftDate, 10);
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(giftDate) || !Number.isFinite(Date.parse(giftDate + 'T12:00:00Z')) || new Date(giftDate + 'T12:00:00Z').toISOString().slice(0, 10) !== giftDate) {
    throw new AdminError(422, 'INVALID_DATE', 'Choose a valid gift date.');
  }
  const amountCents = body.amountCents;
  if (typeof amountCents !== 'number' || !Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > 1000000000) throw new AdminError(422, 'INVALID_AMOUNT', 'Enter a positive gift amount with up to two decimal places.');
  const method = text(body.method, 30);
  if (!METHODS.includes(method as typeof METHODS[number])) throw new AdminError(422, 'INVALID_METHOD', 'Choose check, cash, bank transfer, CSM Zelle, CSM Venmo, or CSM PayPal. Personally held gifts use the settlement workflow.');
  const reference = text(body.reference ?? '', 160, method !== 'Cash');
  const designation = text(body.designation, 200), note = text(typeof body.note==='string'?body.note.replace(/\r?\n/g,' '):body.note??'', 2000, false);
  if (body.confirmUniqueSource !== true || body.ministryGiftConfirmed !== true || body.directReceived !== true) throw new AdminError(422, 'CONFIRM_GIFT', 'Confirm this is a ministry gift received directly by CSM and has not already been recorded.');
  const data = JSON.stringify({ firstName, lastName, email, giftDate, amountCents, method, reference, designation, note });
  const prior = await env.LEDGER_DB.prepare('SELECT guided_gift_request_json FROM income WHERE id=?').bind(id).first<{ guided_gift_request_json: string | null }>();
  if (prior) {
    if (prior.guided_gift_request_json !== data) throw new AdminError(409, 'GIFT_CHANGED', 'This save reference already belongs to a different gift. Reload before entering another gift.');
    return adminJson({ id, duplicate: true });
  }
  if(reference){
    const duplicate=await env.LEDGER_DB.prepare(`SELECT p.id FROM income_payments p JOIN income i ON i.id=p.income_id WHERE p.payment_method=? AND p.reference_number=? AND lower(i.payer_name)=lower(?) AND lower(COALESCE(i.donor_email,''))=? LIMIT 1`).bind(method,reference,firstName+' '+lastName,email).first();
    if(duplicate)throw new AdminError(409,'DUPLICATE_REFERENCE','A payment with this method and reference already exists. Review the existing gift in the ledger.');
  }
  const now = new Date().toISOString();
  // Income and payment share a transaction: a lost response can safely repeat this exact save.
  try {
    await env.LEDGER_DB.batch([
      env.LEDGER_DB.prepare(`INSERT INTO income(id,income_date,payer_name,donor_email,amount,program,income_kind,description,payment_method,tax_year,notes,guided_gift_request_json,created_at,updated_at)
        VALUES(?,?,?,?,?,'HopeSojourns','donation',?,?,?,?,?,?,?)`).bind(id, giftDate, firstName + ' ' + lastName, email || null, amountCents / 100, designation+(note?' — Donor instructions: '+note:''), method, Number(giftDate.slice(0, 4)), note, data, now, now),
      env.LEDGER_DB.prepare(`INSERT INTO income_payments(id,income_id,payment_date,amount,payment_method,reference_number,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)`).bind(id, id, giftDate, amountCents / 100, method, reference || null, now, now),
      env.LEDGER_DB.prepare(`INSERT INTO audit_events(id,entity_type,entity_id,event_type,metadata_json,created_at) VALUES(?,'income',?,'guided_gift_created',?,?)`).bind(crypto.randomUUID(), id, JSON.stringify({ actor, amountCents, method }), now),
    ]);
  } catch (error) {
    const saved = await env.LEDGER_DB.prepare('SELECT guided_gift_request_json FROM income WHERE id=?').bind(id).first<{ guided_gift_request_json: string | null }>();
    if (saved?.guided_gift_request_json === data) return adminJson({ id, duplicate: true });
    if(reference)throw new AdminError(409,'SAVE_CONFLICT','The gift could not be saved. Check for an existing gift with this donor and payment reference, then retry the same form.');
    throw error;
  }
  return adminJson({ id }, 201);
}

export async function sendManualGift(request: Request, env: Env, id: string): Promise<Response> {
  const row = await env.LEDGER_DB.prepare("SELECT id FROM income WHERE id=? AND program='HopeSojourns' AND income_kind='donation'").bind(id).first();
  if (!row) throw new AdminError(404, 'NOT_FOUND', 'Donation not found.');
  return sendLedgerDonation(request, env, id);
}
