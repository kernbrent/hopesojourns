import {automaticallyThankGift} from './gift-thanks';
import {allocationContacts} from './donation-splits';
import { parseDistributionMessage, type CsmDistributionMessage } from "./csm-distribution-contract";
import {
  AdminError, adminJson, authenticate, auditStatement, readAdminJson, secureEqual, type AdminEnv,
} from "./admin";
import { csmLedgerStatement } from "./ledger-admin";

type CsmEnv = AdminEnv & { CSM_DISTRIBUTION_SECRET?: string; CSM_STATUS?: Fetcher };
type InboxStatus = "pending" | "needs_match" | "approved" | "denied" | "failed";
type InboxRow = {
  id: string; idempotency_key: string; payload_json: string; status: InboxStatus;
  matched_person_id: string | null; match_method: string | null;
  recipient_record_id: string | null; callback_status: string; decision_reason: string | null;
};
type PersonRow = { id: string; first_name: string; last_name: string; email: string };
type DonorCandidate = PersonRow & { preferred_name: string | null; phone_normalized: string | null };
type GivingSummaryRow = {
  gross_received: number | null; net_received: number | null; donations: number | null; givers: number | null;
};

const cleanLine = (value: unknown, maximum: number): string | null => {
  if (typeof value !== "string") return null;
  const cleaned = value.normalize("NFKC").replace(/\s+/g, " ").trim();
  return cleaned && cleaned.length <= maximum && !/[\u0000-\u001F\u007F]/.test(cleaned) ? cleaned : null;
};
const normalizedName = (value: string): string => value.normalize("NFKC").toLocaleLowerCase("en-US").replace(/\s+/g, " ").trim();
const normalizedEmail = (value: string): string => value.normalize("NFKC").trim().toLocaleLowerCase("en-US");
const normalizedPhone = (value: string | null): string | null => {
  const digits = (value || "").replace(/\D/g, "");
  const key = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return key.length >= 7 && key.length <= 18 ? key : null;
};

// Suggestions are deliberately broader than automatic email matching. A changed
// email must not hide an existing contact or silently create a duplicate.
async function donorCandidates(env: CsmEnv, masterDonorId: string | null, name: string, email: string, phone: string | null): Promise<DonorCandidate[]> {
  const result = await env.DB.prepare(`SELECT id,first_name,last_name,email,preferred_name,phone_normalized FROM people WHERE
    (?1<>'' AND email_normalized=?1) OR lower(trim(first_name||' '||last_name))=?2
    OR lower(trim(preferred_name||' '||last_name))=?2
    OR (?3 IS NOT NULL AND (phone_normalized=?3 OR phone_normalized='1'||?3))
    OR id IN(SELECT person_id FROM csm_donor_links WHERE master_donor_id=?4)
    ORDER BY last_name,first_name,id`).bind(email,name,phone,masterDonorId).all<DonorCandidate>();
  return result.results;
}

async function requireSecret(request: Request, env: CsmEnv): Promise<void> {
  const supplied = request.headers.get("X-CSM-Distribution-Secret") || "";
  if (!env.CSM_DISTRIBUTION_SECRET || !(await secureEqual(supplied, env.CSM_DISTRIBUTION_SECRET))) {
    throw new AdminError(401, "CSM_AUTH_REQUIRED", "Unauthorized distribution request.");
  }
}

async function inboxByKey(env: CsmEnv, key: string): Promise<InboxRow | null> {
  return env.DB.prepare(
    `SELECT id, idempotency_key, payload_json, status, matched_person_id, match_method,
      recipient_record_id, callback_status, decision_reason FROM csm_distribution_inbox WHERE idempotency_key = ?1`,
  ).bind(key).first<InboxRow>();
}

async function matchDonor(env: CsmEnv, message: CsmDistributionMessage): Promise<{
  personId: string | null; method: "master_link" | "email" | null; status: "pending" | "needs_match";
}> {
  if (message.transaction.direction === "sent") return { personId: null, method: null, status: "pending" };
  if(message.personalGift){
    const contact=await env.DB.prepare('SELECT id FROM people WHERE id=?').bind(message.personalGift.contactId).first<{id:string}>();
    return {personId:contact?.id||null,method:contact?'master_link':null,status:contact?'pending':'needs_match'};
  }
  const email=normalizedEmail(message.party.email||'');
  const candidates=await env.DB.prepare(`SELECT p.id,p.first_name,p.last_name,p.preferred_name,p.email_normalized,p.email_shared,
    EXISTS(SELECT 1 FROM csm_donor_links d WHERE d.master_donor_id=?1 AND d.person_id=p.id) AS linked,
    (SELECT COUNT(*) FROM people q WHERE (p.email_normalized<>'' AND q.email_normalized=p.email_normalized) OR (?2<>'' AND q.email_normalized=?2)) AS email_count
    FROM people p WHERE p.id=(SELECT person_id FROM csm_donor_links WHERE master_donor_id=?1) OR (?2<>'' AND p.email_normalized=?2) LIMIT 3`).bind(message.masterDonorId,email)
    .all<{id:string;first_name:string;last_name:string;preferred_name:string|null;email_normalized:string;email_shared:number;linked:number;email_count:number}>();
  const linked=candidates.results.find(p=>p.linked);
  const person=linked||(candidates.results.length===1?candidates.results[0]:null);
  if(!person)return {personId:null,method:null,status:'needs_match'};
  const sourceName=normalizedName(message.party.displayName||message.displayName);
  const names=[normalizedName(person.first_name+' '+person.last_name),person.preferred_name?normalizedName(person.preferred_name+' '+person.last_name):''];
  if(person.email_shared||person.email_count>1||!names.includes(sourceName))return {personId:null,method:null,status:'needs_match'};
  return {personId:person.id,method:linked?'master_link':'email',status:'pending'};
}

export async function currentGivingSummary(env: CsmEnv, at = new Date()): Promise<{
  year: number; grossReceived: number; netReceived: number; donations: number; givers: number;
}> {
  const year = at.getUTCFullYear();
  const start = `${year}-01-01T00:00:00.000Z`;
  const end = `${year + 1}-01-01T00:00:00.000Z`;
  const row = await env.DB.prepare(
    `SELECT
       COALESCE(SUM(CASE WHEN direction = 'received' THEN gross ELSE 0 END), 0) AS gross_received,
       COALESCE(SUM(CASE WHEN direction = 'received' THEN net ELSE 0 END), 0) AS net_received,
       COALESCE(SUM(CASE WHEN direction = 'received' THEN 1 ELSE 0 END), 0) AS donations,
       COUNT(DISTINCT CASE WHEN direction = 'received' THEN person_id END) AS givers
     FROM financial_transactions WHERE transaction_date >= ?1 AND transaction_date < ?2`,
  ).bind(start, end).first<GivingSummaryRow>();
  return {
    year, grossReceived: Number(row?.gross_received ?? 0), netReceived: Number(row?.net_received ?? 0),
    donations: Number(row?.donations ?? 0), givers: Number(row?.givers ?? 0),
  };
}

// Later bank-only clearance revises the existing inbox record, never donor income.
async function refreshPersonalSettlement(env:CsmEnv,row:InboxRow,next:CsmDistributionMessage):Promise<Response>{
 const prior=parseDistributionMessage(JSON.parse(row.payload_json)),a=prior.personalGift,b=next.personalGift;
 const result=(r:InboxRow,revision:number,duplicate=true)=>adminJson({inboxId:r.id,status:r.status,recordId:r.recipient_record_id,sourceRevision:revision,duplicate});
 if(next.sourceRevision<prior.sourceRevision)return result(row,prior.sourceRevision);
 if(next.sourceRevision===prior.sourceRevision){
   if(JSON.stringify(prior)!==JSON.stringify(next))throw new AdminError(409,'GIFT_SOURCE_CHANGED','A repeated personal gift revision must be identical.');
   return result(row,prior.sourceRevision);
 }
 if(!a?.reviewOverride?.unsettledCents||!b||row.status==='denied')throw new AdminError(409,'SETTLEMENT_LOCKED','Only an early-forwarded gift can receive later bank clearance.');
 const same=(left:unknown,right:unknown)=>JSON.stringify(left)===JSON.stringify(right);
 const snapshot=(m:CsmDistributionMessage)=>({messageId:m.messageId,idempotencyKey:m.idempotencyKey,sentAt:m.sentAt,destination:m.destination,product:m.product,displayName:m.displayName,masterDonorId:m.masterDonorId,party:m.party,transaction:m.transaction});
 if(!same(snapshot(prior),snapshot(next))||!same([a.contactId,a.receivedBy,a.method,a.reference,a.designation],[b.contactId,b.receivedBy,b.method,b.reference,b.designation]))throw new AdminError(409,'ORIGINAL_GIFT_CHANGED','The donor, gross amount, fees, original date, and receipt reference cannot change after forwarding.');
 if(!a.movements.every(m=>same(m,b.movements.find(x=>x.id===m.id)))||b.movements.some(m=>!a.movements.some(x=>x.id===m.id)&&m.kind!=='transfer'))throw new AdminError(409,'SETTLEMENT_CHANGED','Previous movements must be preserved; add only actual cleared bank transfers.');
 const remaining=b.reviewOverride?.unsettledCents??0;
 if(remaining>=a.reviewOverride.unsettledCents||b.reviewOverride&&(!same([a.reviewOverride.reason,a.reviewOverride.actor,a.reviewOverride.recordedAt,a.reviewOverride.missingEvidence],[b.reviewOverride.reason,b.reviewOverride.actor,b.reviewOverride.recordedAt,b.reviewOverride.missingEvidence])))throw new AdminError(409,'INVALID_SETTLEMENT_REVISION','A bank clearance revision must reduce the outstanding balance and preserve the original explanation.');
 const payload=JSON.stringify(next),now=new Date().toISOString();
 const audit=auditStatement(env,'csm_distribution',row.id,'bank_settlement_revision',{priorRevision:prior.sourceRevision,sourceRevision:next.sourceRevision,previousReviewOverride:a.reviewOverride,previousUnsettledCents:a.reviewOverride.unsettledCents,unsettledCents:remaining,newTransfers:b.movements.filter(m=>!a.movements.some(x=>x.id===m.id))});
 // Audit and source revision are atomic; conditional guard prevents stale concurrent overwrites.
 const updated=await env.DB.batch([env.DB.prepare("UPDATE csm_distribution_inbox SET payload_json=?,source_revision=?,updated_at=? WHERE id=? AND payload_json=? AND status<>'denied'").bind(payload,next.sourceRevision,now,row.id,row.payload_json),audit]);
 if(!updated[0]?.meta.changes)throw new AdminError(409,'SETTLEMENT_RACED','The gift changed. Retry the same settlement safely.');
 const latest=await inboxByKey(env,row.idempotency_key);return result(latest||row,next.sourceRevision,false);
}
async function receive(request: Request, env: CsmEnv): Promise<Response> {
  await requireSecret(request, env);
  const message = parseDistributionMessage(await request.json().catch(() => null));
  if (message.destination !== "HopeSojourns") throw new AdminError(422, "WRONG_DESTINATION", "This message is not for Hope Sojourns.");
  const duplicate = await inboxByKey(env, message.idempotencyKey);
  if (duplicate) return message.personalGift?refreshPersonalSettlement(env,duplicate,message):adminJson({ inboxId: duplicate.id, status: duplicate.status, recordId: duplicate.recipient_record_id, duplicate: true });
  if(message.personalGift&&message.sourceRevision!==1)throw new AdminError(409,'ORIGINAL_GIFT_REQUIRED','Receive the original gift before its settlement update.');
  const match = await matchDonor(env, message);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO csm_distribution_inbox
          (id, message_id, idempotency_key, schema_version, source_record_id, source_transaction_id,
           source_event_code, source_revision, direction, display_name, master_donor_id, payload_json,
           status, matched_person_id, match_method, received_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?16)`,
      ).bind(
        id, message.messageId, message.idempotencyKey, message.schemaVersion,
        message.transaction.sourceRecordId, message.transaction.paypalTransactionId,
        message.transaction.eventCode, message.sourceRevision, message.transaction.direction,
        message.displayName, message.masterDonorId, JSON.stringify(message), match.status,
        match.personId, match.method, now,
      ),
      auditStatement(env, "csm_distribution", id, "received", {
        direction: message.transaction.direction, displayName: message.displayName, matchMethod: match.method, reviewOverride: message.personalGift?.reviewOverride,
      }),
    ]);
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      const raced = await inboxByKey(env, message.idempotencyKey);
      if (raced) return message.personalGift?refreshPersonalSettlement(env,raced,message):adminJson({ inboxId: raced.id, status: raced.status, recordId: raced.recipient_record_id, duplicate: true });
    }
    throw error;
  }
  return adminJson({ inboxId: id, status: match.status, recordId: null, sourceRevision:message.sourceRevision }, 202);
}

async function candidates(env: CsmEnv, message: CsmDistributionMessage): Promise<PersonRow[]> {
  return donorCandidates(env, message.masterDonorId, normalizedName(message.party.displayName||message.displayName),
    normalizedEmail(message.party.email||''), normalizedPhone(message.party.phone));
}

async function listInbox(request: Request, env: CsmEnv): Promise<Response> {
  await authenticate(request, env);
  const status = new URL(request.url).searchParams.get("status") || "open";
  const allowed = ["pending", "needs_match", "approved", "denied", "failed"];
  if (status !== "open" && status !== "all" && !allowed.includes(status)) {
    throw new AdminError(422, "INVALID_STATUS", "Choose a valid inbox status.");
  }
  const where = status === "all" ? "" : status === "open"
    ? "WHERE inbox.status IN ('pending', 'needs_match', 'failed')" : "WHERE inbox.status = ?1";
  const result = await env.DB.prepare(
    `SELECT inbox.id, inbox.idempotency_key, inbox.payload_json, inbox.status,
      inbox.matched_person_id, inbox.match_method, inbox.decision_reason,
      inbox.recipient_record_id, inbox.callback_status, inbox.callback_error,
      inbox.received_at, inbox.updated_at, inbox.decided_at,
      person.first_name AS matched_first_name, person.last_name AS matched_last_name,
      person.email AS matched_email
     FROM csm_distribution_inbox AS inbox
     LEFT JOIN people AS person ON person.id = inbox.matched_person_id
     ${where} ORDER BY inbox.received_at DESC LIMIT 250`,
  ).bind(...(status === "open" || status === "all" ? [] : [status])).all<Record<string, unknown>>();
  const grouped = await env.DB.prepare("SELECT status, COUNT(*) AS count FROM csm_distribution_inbox GROUP BY status")
    .all<{ status: string; count: number }>();
  const givingSummary = await currentGivingSummary(env);
  const messages = await Promise.all(result.results.map(async row => {
    const message = parseDistributionMessage(JSON.parse(String(row.payload_json)));
    const open=['pending','needs_match','failed'].includes(String(row.status));
    const current=open?await matchDonor(env,message):null;
    const matchId=open?current?.personId:row.matched_person_id;
    const matched=matchId?await env.DB.prepare('SELECT id,first_name,last_name,email FROM people WHERE id=?').bind(matchId).first<PersonRow>():null;
    return {
      requiresDonorReview:open&&message.transaction.direction==='received'&&!current?.personId,
      id: row.id, idempotencyKey: row.idempotency_key, status: open&&current?.status==='needs_match'?'needs_match':row.status,
      matchMethod: open?current?.method:row.match_method, decisionReason: row.decision_reason,
      recordId: row.recipient_record_id, callbackStatus: row.callback_status,
      callbackError: row.callback_error, receivedAt: row.received_at,
      updatedAt: row.updated_at, decidedAt: row.decided_at,
      displayName: message.displayName, direction: message.transaction.direction,
      party: message.party, transaction: message.transaction, personalGift:message.personalGift, ledgerIncome:message.ledgerIncome,
      matchedPerson: matched ? {
        id: matched.id, firstName: matched.first_name,
        lastName: matched.last_name, email: matched.email,
      } : null,
      candidates: await candidates(env, message),
    };
  }));
  return adminJson({ messages, counts: Object.fromEntries(grouped.results.map(row => [row.status, Number(row.count)])), givingSummary });
}

async function inboxRecord(env: CsmEnv, id: string): Promise<{ row: InboxRow; message: CsmDistributionMessage }> {
  const row = await env.DB.prepare(
    `SELECT id, idempotency_key, payload_json, status, matched_person_id, match_method,
      recipient_record_id, callback_status, decision_reason FROM csm_distribution_inbox WHERE id = ?1`,
  ).bind(id).first<InboxRow>();
  if (!row) throw new AdminError(404, "INBOX_NOT_FOUND", "This CSM transaction was not found.");
  return { row, message: parseDistributionMessage(JSON.parse(row.payload_json)) };
}

async function notifyCsm(env: CsmEnv, row: InboxRow, status: InboxStatus, reason: string | null): Promise<"sent" | "failed"> {
  const now = new Date().toISOString();
  try {
    if (env.ENVIRONMENT === "test" || !env.CSM_STATUS || !env.CSM_DISTRIBUTION_SECRET) throw new Error("CSM status binding is not configured");
    const response = await env.CSM_STATUS.fetch("https://csm.internal/internal/csm-distribution/status", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSM-Distribution-Secret": env.CSM_DISTRIBUTION_SECRET },
      body: JSON.stringify({
        idempotencyKey: row.idempotency_key, status, inboxId: row.id,
        recordId: row.recipient_record_id, reason,
      }),
    });
    if (!response.ok) throw new Error(`CSM returned HTTP ${response.status}`);
    await env.DB.prepare(
      "UPDATE csm_distribution_inbox SET callback_status = 'sent', callback_attempts = callback_attempts + 1, callback_error = NULL, updated_at = ?1 WHERE id = ?2",
    ).bind(now, row.id).run();
    return "sent";
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown callback error";
    await env.DB.prepare(
      "UPDATE csm_distribution_inbox SET callback_status = 'failed', callback_attempts = callback_attempts + 1, callback_error = ?1, updated_at = ?2 WHERE id = ?3",
    ).bind(detail, now, row.id).run();
    return "failed";
  }
}

function newDonor(body: Record<string, unknown>, message: CsmDistributionMessage): {
  firstName: string; lastName: string; email: string; phone: string | null;
} {
  const donor = typeof body.donor === "object" && body.donor !== null ? body.donor as Record<string, unknown> : {};
  const firstName = cleanLine(donor.firstName, 70);
  const lastName = cleanLine(donor.lastName, 70);
  const email = cleanLine(donor.email ?? message.party.email, 254);
  const phone = cleanLine(donor.phone ?? message.party.phone, 40);
  if (!firstName || !lastName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail(email))) {
    throw new AdminError(422, "DONOR_DETAILS_REQUIRED", "Enter the donor's first name, last name, and valid email address.");
  }
  return { firstName, lastName, email, phone };
}

async function approve(request: Request, env: CsmEnv, id: string): Promise<Response> {
  const session = await authenticate(request, env, true);
  const body = await readAdminJson(request);
  const { row, message } = await inboxRecord(env, id);
  if (row.status === "approved") return adminJson({ success: true, status: "approved", recordId: row.recipient_record_id, duplicate: true });
  if (row.status === "denied") throw new AdminError(409, "ALREADY_DENIED", "This transaction was already denied.");
  const statements: D1PreparedStatement[] = [];
  const now = new Date().toISOString();
  let personId: string | null = null;
  let matchMethod: string | null = null;
  if (message.transaction.direction === "received") {
    const requested = cleanLine(body.personId, 64);
    const refreshedMatch = await matchDonor(env, message);
    if ((!refreshedMatch.personId || (requested && requested!==refreshedMatch.personId)) && body.confirmDonor!==true) {
      throw new AdminError(409,'DONOR_REVIEW_REQUIRED','Review this gift individually and confirm the actual donor. Shared email or a different name cannot select the donor automatically.');
    }
    personId = requested || refreshedMatch.personId || null;
    if(message.personalGift&&personId!==message.personalGift.contactId)throw new AdminError(409,"ORIGINAL_DONOR_REQUIRED","Use the original donor selected in CSM. Correct the source before receiving this gift.");
    if (personId) {
      const exists = await env.DB.prepare("SELECT id FROM people WHERE id = ?1").bind(personId).first<{ id: string }>();
      if (!exists) throw new AdminError(422, "PERSON_NOT_FOUND", "Choose an existing donor or create a new one.");
      matchMethod = requested ? "manual" : refreshedMatch.method;
    } else {
      const input = newDonor(body, message);
      const name = normalizedName(input.firstName+' '+input.lastName);
      const phone = normalizedPhone(input.phone);
      const possible = await donorCandidates(env, message.masterDonorId, name, normalizedEmail(input.email), phone);
      const sameName = (person: DonorCandidate) => [normalizedName(person.first_name+' '+person.last_name),
        normalizedName((person.preferred_name||person.first_name)+' '+person.last_name)].includes(name);
      const phoneMatches = phone ? possible.filter(person => sameName(person) && normalizedPhone(person.phone_normalized)===phone) : [];
      const exactMatches = await env.DB.prepare(
        `SELECT id FROM people WHERE email_normalized = ?1
         AND first_name_normalized = ?2 AND last_name_normalized = ?3 LIMIT 2`,
      ).bind(normalizedEmail(input.email), normalizedName(input.firstName), normalizedName(input.lastName))
        .all<{ id: string }>();
      const identities = new Set([...exactMatches.results, ...phoneMatches].map(person => person.id));
      if (identities.size > 1) {
        throw new AdminError(409, "DONOR_CHOICE_REQUIRED", "More than one contact matches the donor details. Select the correct existing contact before approving.");
      }
      if (identities.size === 1) {
        personId = [...identities][0]!;
        matchMethod = exactMatches.results.length ? "email" : "manual";
      } else {
        if (possible.length && body.confirmNewDonor!==true) {
          throw new AdminError(409, "DONOR_CHOICE_REQUIRED", "Possible existing contacts were found. Select the correct contact, or verify that this is a different person before creating a new donor.");
        }
        personId = crypto.randomUUID();
        matchMethod = "new_donor";
        statements.push(env.DB.prepare(
          `INSERT INTO people
            (id, first_name, last_name, first_name_normalized, last_name_normalized,
             email, email_normalized, phone, phone_normalized, contact_preference,
             preferred_name, address_line_1, address_line_2, city, region, postal_code, country,
             record_source, contact_status, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'email', NULL, ?10, ?11, ?12, ?13, ?14, ?15,
             'manual', 'active', ?16, ?16)`,
        ).bind(
          personId, input.firstName, input.lastName, normalizedName(input.firstName), normalizedName(input.lastName),
          input.email, normalizedEmail(input.email), input.phone, normalizedPhone(input.phone),
          message.party.address?.line1 ?? null, message.party.address?.line2 ?? null, message.party.address?.city ?? null,
          message.party.address?.state ?? null, message.party.address?.postalCode ?? null, message.party.address?.countryCode ?? null, now,
        ));
      }
    }
    statements.push(
      env.DB.prepare(
        `INSERT INTO csm_donor_links (master_donor_id, person_id, created_from_inbox_id, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?4)
         ON CONFLICT (master_donor_id) DO UPDATE SET person_id = excluded.person_id, updated_at = excluded.updated_at`,
      ).bind(message.masterDonorId, personId, id, now),
    );
  }
  const recordId = crypto.randomUUID();
  const ledgerId = crypto.randomUUID();
  // Gift-save triggers (0043) add Donor and remove Potential Donor atomically.
  statements.push(
    env.DB.prepare(
      `INSERT INTO financial_transactions
        (id, source_inbox_id, idempotency_key, paypal_transaction_id, paypal_event_code,
         transaction_date, direction, display_name, person_id, currency, gross, fee, net,
         item_name, item_id, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`,
    ).bind(
      recordId, id, row.idempotency_key, message.transaction.paypalTransactionId,
      message.transaction.eventCode, message.transaction.eventDate, message.transaction.direction,
      message.displayName, personId, message.transaction.currency, message.transaction.gross,
      message.transaction.fee, message.transaction.net, message.transaction.itemName,
      message.transaction.itemId, now,
    ),
    csmLedgerStatement(env, {
      ledgerId, financialTransactionId: recordId, idempotencyKey: row.idempotency_key,
      transactionDate: message.transaction.eventDate, direction: message.transaction.direction,
      displayName: message.displayName, personId, currency: message.transaction.currency,
      gross: message.transaction.gross, fee: message.transaction.fee, net: message.transaction.net,
      itemName: message.transaction.itemName, eventCode: message.transaction.eventCode, createdAt: now, paymentType:message.personalGift?.method || message.ledgerIncome?.paymentMethod || undefined,
    }),
    env.DB.prepare(
      `UPDATE csm_distribution_inbox SET status = 'approved', matched_person_id = ?1, match_method = ?2,
       recipient_record_id = ?3, callback_status = 'pending', decision_reason = NULL,
       decided_at = ?4, decided_by_session_id = ?5, updated_at = ?4 WHERE id = ?6`,
    ).bind(personId, matchMethod, recordId, now, session.id, id),
    auditStatement(env, "csm_distribution", id, "approved", { recordId, personId, matchMethod }),
  );
  if(message.personalGift){
    for(const m of message.personalGift.movements.filter(m=>m.kind==='expense'))statements.push(env.DB.prepare(`INSERT INTO ledger_entries(id,source_type,import_key,content_fingerprint,transaction_date,entry_type,payment_type,expense_category,budget_category,amount,name,note,transaction_purpose,charitable_amount,currency,accounting_class,created_at,updated_at) VALUES(?,'manual',?,?,?,'expense',?,'Ministry support',?,?,?,?,'general',0,'USD','operating',?,?)`).bind(crypto.randomUUID(),'personal-expense:'+m.id,m.id,m.date,message.personalGift.method,message.personalGift.designation,m.amountCents/100,m.description,'Paid from gift '+message.transaction.paypalTransactionId+'; evidence held in CSM; '+m.reference,now,now));
  }
  if(message.donorAllocations?.length){
    const allocations=message.donorAllocations.map(a=>({...a,personId:undefined}));
    statements.push(...await allocationContacts(env,allocations,now));
    statements.push(env.DB.prepare('INSERT INTO donation_splits(entry_id,revision,allocations_json,updated_at,actor) VALUES(?,1,?,?,?)').bind(ledgerId,JSON.stringify(allocations),now,session.user_id));
  }
  try {
    await env.DB.batch(statements);
  } catch (error) {
    if (matchMethod === "new_donor" && error instanceof Error && error.message.includes("UNIQUE constraint failed: people.")) {
      throw new AdminError(409, "DONOR_CHOICE_REQUIRED", "This donor already exists. Refresh the Payment inbox and select the existing donor before approving.");
    }
    throw error;
  }
  const thanks=message.personalGift?null:await automaticallyThankGift(env,ledgerId,session.user_id);
  const callbackStatus = await notifyCsm(env, { ...row, recipient_record_id: recordId }, "approved", null);
  return adminJson({ success: true, status: "approved", recordId, personId, matchMethod,
    createdPerson: matchMethod === "new_donor", callbackStatus, thanks });
}

async function deny(request: Request, env: CsmEnv, id: string): Promise<Response> {
  const session = await authenticate(request, env, true);
  const body = await readAdminJson(request);
  const reason = cleanLine(body.reason, 500);
  if (!reason) throw new AdminError(422, "REASON_REQUIRED", "Enter a reason for denying this transaction.");
  const { row } = await inboxRecord(env, id);
  if (row.status === "approved") throw new AdminError(409, "ALREADY_APPROVED", "This transaction was already approved.");
  if (row.status === "denied") return adminJson({ success: true, status: "denied", duplicate: true });
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE csm_distribution_inbox SET status = 'denied', decision_reason = ?1,
       callback_status = 'pending', decided_at = ?2, decided_by_session_id = ?3, updated_at = ?2 WHERE id = ?4`,
    ).bind(reason, now, session.id, id),
    auditStatement(env, "csm_distribution", id, "denied", { reason }),
  ]);
  return adminJson({ success: true, status: "denied", callbackStatus: await notifyCsm(env, row, "denied", reason) });
}

async function retryNotification(request: Request, env: CsmEnv, id: string): Promise<Response> {
  await authenticate(request, env, true);
  const { row } = await inboxRecord(env, id);
  if (row.status !== "approved" && row.status !== "denied") {
    throw new AdminError(409, "DECISION_REQUIRED", "Approve or deny this transaction before notifying CSM.");
  }
  const callbackStatus = await notifyCsm(env, row, row.status, row.status === "denied" ? row.decision_reason : null);
  return adminJson({ success: callbackStatus === "sent", callbackStatus });
}
function recognizedAdminError(error: unknown): AdminError | null {
  if (error instanceof AdminError) return error;
  if (
    error instanceof Error
    && typeof (error as { status?: unknown }).status === "number"
    && typeof (error as { code?: unknown }).code === "string"
  ) {
    return error as AdminError;
  }
  return null;
}


export async function handleCsmDelivery(request: Request, env: CsmEnv): Promise<Response> {
  try {
    if (request.method !== "POST") throw new AdminError(405, "METHOD_NOT_ALLOWED", "Method not allowed.");
    return await receive(request, env);
  } catch (error) {
    const recognized = recognizedAdminError(error);
    if (recognized) return adminJson({ error: recognized.message, code: recognized.code }, recognized.status, recognized.headers);
    console.error(JSON.stringify({ event: "csm_delivery_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return adminJson({ error: "The CSM transaction could not be received.", code: "SERVER_ERROR" }, 500);
  }
}

export async function handleCsmAdminRequest(request: Request, env: CsmEnv, path: string): Promise<Response> {
  try {
    if (request.method === "GET" && path === "/admin/csm-inbox") return await listInbox(request, env);
    const approveMatch = path.match(/^\/admin\/csm-inbox\/([0-9a-f-]{36})\/approve$/i);
    if (request.method === "POST" && approveMatch) return await approve(request, env, approveMatch[1]!);
    const denyMatch = path.match(/^\/admin\/csm-inbox\/([0-9a-f-]{36})\/deny$/i);
    if (request.method === "POST" && denyMatch) return await deny(request, env, denyMatch[1]!);
    const notifyMatch = path.match(/^\/admin\/csm-inbox\/([0-9a-f-]{36})\/notify$/i);
    if (request.method === "POST" && notifyMatch) return await retryNotification(request, env, notifyMatch[1]!);
    throw new AdminError(404, "NOT_FOUND", "Not found.");
  } catch (error) {
    const recognized = recognizedAdminError(error);
    if (recognized) return adminJson({ error: recognized.message, code: recognized.code }, recognized.status, recognized.headers);
    console.error(JSON.stringify({ event: "csm_admin_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return adminJson({ error: "The CSM inbox encountered an unexpected error.", code: "SERVER_ERROR" }, 500);
  }
}
