"use strict";

const API_BASE = "/api/interest/admin";
const LEDGER_RECEIPT_PHONE_PHOTO_MAX_EDGE = 2000;
const LEDGER_RECEIPT_PHONE_PHOTO_JPEG_QUALITY = 0.82;
const ADMIN_VERSION_URL = "/admin/version.json";
const ADMIN_BUILD = document.documentElement.dataset.adminBuild || "";
const ADMIN_UPDATE_ATTEMPT_KEY = "hope-sojourns-admin-update-attempt";
const ADMIN_REMEMBER_ME_PREFERENCE_KEY = "hope-sojourns-admin-remember-me";
const ADMIN_NAVIGATION_SESSION_KEY = "hope-sojourns-admin-navigation";
const ADMIN_SIDEBAR_KEY = "hope-sojourns-admin-sidebar-collapsed";
const ADMIN_RESUME_REFRESH_AFTER_MS = 60_000;

function preventDialogBackdropDismissal() {
  document.querySelectorAll("dialog").forEach(dialog => dialog.setAttribute("closedby", "closerequest"));
  document.addEventListener("click", event => {
    if (!(event.target instanceof HTMLDialogElement) || !event.target.open) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

preventDialogBackdropDismissal();
const adminEnvironmentBadge = document.querySelector("[data-admin-environment]");
const adminReturnLink = document.querySelector("[data-admin-return]");
const adminEnvironmentNote = document.querySelector("[data-admin-environment-note]");
const adminHostname = window.location.hostname.toLowerCase();
const isTestAdminHost = adminHostname === "test.hopesojourns.com"
  || adminHostname === "hopesojourns-test.pages.dev"
  || adminHostname.endsWith(".hopesojourns-test.pages.dev");
const isProductionAdminHost = ["hopesojourns.com", "www.hopesojourns.com", "hopesojourns.pages.dev"].includes(adminHostname);

if (adminEnvironmentBadge) {
  adminEnvironmentBadge.textContent = isTestAdminHost ? "Test portal" : isProductionAdminHost ? "Production portal" : "Preview portal";
}
if (adminReturnLink) {
  adminReturnLink.textContent = isTestAdminHost ? "Return to test site" : "Return to Hope Sojourns";
}
if (adminEnvironmentNote) {
  adminEnvironmentNote.textContent = isTestAdminHost
    ? "Private test environment · Go with Hope. Serve with Faith."
    : "Private response portal · Go with Hope. Serve with Faith.";
}

const loginPanel = document.querySelector("#login-panel");
const dashboardPanel = document.querySelector("#dashboard-panel");
const authLoadingPanel = document.querySelector("#admin-auth-loading");
const globalSidebar = document.querySelector("#admin-global-sidebar");
const globalSidebarToggle = document.querySelector("#admin-sidebar-toggle");
const loginForm = document.querySelector("#admin-login-form");
const passwordInput = document.querySelector("#admin-password");
const loginStatus = document.querySelector("#login-status");
const accountMenu = document.querySelector("#admin-account-menu");
const refreshPortalButton = document.querySelector("#refresh-portal");
const changePasswordDialog = document.querySelector("#change-password-dialog");
const changePasswordForm = document.querySelector("#change-password-form");
const changePasswordStatus = document.querySelector("#change-password-status");
const currentPasswordInput = document.querySelector("#current-admin-password");
const peopleList = document.querySelector("#people-list");
const submissionsList = document.querySelector("#submissions-list");
const csmInboxViewTab = document.querySelector("#csm-inbox-view-tab");
const csmInboxWorkspace = document.querySelector("#csm-inbox-workspace");
const csmInboxList = document.querySelector("#csm-inbox-list");
const csmInboxFilter = document.querySelector("#csm-inbox-filter");
const csmInboxBadge = document.querySelector("#csm-inbox-badge");
const approveAllCsmInboxButton = document.querySelector("#approve-all-csm-inbox");
const viewCsmDonorsButton = document.querySelector("#view-csm-donors");
const csmGivingYear = document.querySelector("#csm-giving-year");
const csmNetYear = document.querySelector("#csm-net-year");
const csmGrossReceived = document.querySelector("#csm-gross-received");
const csmNetReceived = document.querySelector("#csm-net-received");
const csmDonationCount = document.querySelector("#csm-donation-count");
const csmGiverCount = document.querySelector("#csm-giver-count");
const ledgerViewTab = document.querySelector("#ledger-view-tab");
const ledgerWorkspace = document.querySelector("#ledger-workspace");
const ledgerFilters = document.querySelector("#ledger-filters");
const ledgerTableShell = document.querySelector("#ledger-table-shell");
const ledgerStatus = document.querySelector("#ledger-status");
const ledgerIncome = document.querySelector("#ledger-income");
const ledgerExpense = document.querySelector("#ledger-expense");
const ledgerTransfer = document.querySelector("#ledger-transfer");
const ledgerBalance = document.querySelector("#ledger-balance");
const ledgerCount = document.querySelector("#ledger-count");
const ledgerPageLabel = document.querySelector("#ledger-page-label");
const previousLedgerPage = document.querySelector("#previous-ledger-page");
const nextLedgerPage = document.querySelector("#next-ledger-page");
const addLedgerEntryButton = document.querySelector("#add-ledger-entry");
const importLedgerButton = document.querySelector("#import-ledger");
const exportLedgerButton = document.querySelector("#export-ledger");
const ledgerEntryDialog = document.querySelector("#ledger-entry-dialog");
const closeLedgerEntryDialog = document.querySelector("#close-ledger-entry-dialog");
const ledgerEntryForm = document.querySelector("#ledger-entry-form");
const ledgerEntryStatus = document.querySelector("#ledger-entry-status");
const ledgerPersonSelect = document.querySelector("#ledger-person-select");
const ledgerPaymentTypes = document.querySelector("#ledger-payment-types");
const ledgerEntryTitle = document.querySelector("#ledger-entry-title");
const saveLedgerEntryButton = document.querySelector("#save-ledger-entry");
const ledgerExpenseCategories = document.querySelector("#ledger-expense-categories");
const ledgerBudgetCategories = document.querySelector("#ledger-budget-categories");
const ledgerImportDialog = document.querySelector("#ledger-import-dialog");
const closeLedgerImportDialog = document.querySelector("#close-ledger-import-dialog");
const ledgerImportForm = document.querySelector("#ledger-import-form");
const ledgerImportFile = document.querySelector("#ledger-import-file");
const previewLedgerImportButton = document.querySelector("#preview-ledger-import");
const ledgerImportStatus = document.querySelector("#ledger-import-status");
const ledgerImportPreview = document.querySelector("#ledger-import-preview");
const ledgerImportFileName = document.querySelector("#ledger-import-file-name");
const ledgerImportNew = document.querySelector("#ledger-import-new");
const ledgerImportLoaded = document.querySelector("#ledger-import-loaded");
const ledgerImportConflicts = document.querySelector("#ledger-import-conflicts");
const ledgerImportErrors = document.querySelector("#ledger-import-errors");
const ledgerImportHelp = document.querySelector("#ledger-import-help");
const ledgerImportTableShell = document.querySelector("#ledger-import-table-shell");
const chooseAnotherLedgerImportButton = document.querySelector("#choose-another-ledger-import");
const commitLedgerImportButton = document.querySelector("#commit-ledger-import");
const ledgerReceiptDialog = document.querySelector("#ledger-receipt-dialog");
const closeLedgerReceiptDialog = document.querySelector("#close-ledger-receipt-dialog");
const ledgerReceiptEntrySummary = document.querySelector("#ledger-receipt-entry-summary");
const ledgerReceiptStatus = document.querySelector("#ledger-receipt-status");
const ledgerReceiptList = document.querySelector("#ledger-receipt-list");
const ledgerReceiptCount = document.querySelector("#ledger-receipt-count");
const ledgerReceiptCameraInput = document.querySelector("#ledger-receipt-camera-input");
const ledgerReceiptFileInput = document.querySelector("#ledger-receipt-file-input");
const takeLedgerReceiptPhotoButton = document.querySelector("#take-ledger-receipt-photo");
const chooseLedgerReceiptFilesButton = document.querySelector("#choose-ledger-receipt-files");
const peopleGrid = document.querySelector("#people-grid");
const teamsWorkspace = document.querySelector("#teams-workspace");
const teamsList = document.querySelector("#teams-list");
const ledgerImportSelectionCount = document.querySelector("#ledger-import-selection-count");
const removeSelectedLedgerImportButton = document.querySelector("#remove-selected-ledger-import");
const teamCreateForm = document.querySelector("#team-create-form");
const teamCreateStatus = document.querySelector("#team-create-status");
const ministriesWorkspace = document.querySelector("#ministries-workspace");
const ministriesList = document.querySelector("#ministries-list");
const ministryCreateForm = document.querySelector("#ministry-create-form");
const ministryCreateStatus = document.querySelector("#ministry-create-status");
const contactToolbar = document.querySelector("#contact-toolbar");
const addContactButton = document.querySelector("#add-contact");
const importContactsButton = document.querySelector("#import-contacts");
const contactImportDialog = document.querySelector("#contact-import-dialog");
const closeContactImportDialog = document.querySelector("#close-contact-import-dialog");
const contactImportForm = document.querySelector("#contact-import-form");
const contactImportFile = document.querySelector("#contact-import-file");
const previewContactImportButton = document.querySelector("#preview-contact-import");
const contactImportStatus = document.querySelector("#contact-import-status");
const contactImportPreview = document.querySelector("#contact-import-preview");
const contactImportFileName = document.querySelector("#contact-import-file-name");
const contactImportCreates = document.querySelector("#contact-import-creates");
const contactImportUpdates = document.querySelector("#contact-import-updates");
const contactImportErrors = document.querySelector("#contact-import-errors");
const contactImportHelp = document.querySelector("#contact-import-help");
const contactImportTableShell = document.querySelector("#contact-import-table-shell");
const chooseAnotherImportButton = document.querySelector("#choose-another-import");
const commitContactImportButton = document.querySelector("#commit-contact-import");
const submissionsEmpty = document.querySelector("#submissions-empty");
const submissionsStatus = document.querySelector("#submissions-status");
const filterForm = document.querySelector("#submission-filters");
const opportunityFilter = document.querySelector("#opportunity-filter");
const teamFilter = document.querySelector("#team-filter");
const contactTypeFilter = document.querySelector("#contact-type-filter");
const contactAreaFilter = document.querySelector("#contact-area-filter");
const resultsCount = document.querySelector("#results-count");
const recordsTitle = document.querySelector("#records-title");
const mobileWorkspaceSelect = document.querySelector("#admin-mobile-workspace-select");
const peopleViewTab = document.querySelector("#people-view-tab");
const requestsViewTab = document.querySelector("#requests-view-tab");
const gridViewTab = document.querySelector("#grid-view-tab");
const teamsViewTab = document.querySelector("#teams-view-tab");
const ministriesViewTab = document.querySelector("#ministries-view-tab");
const internshipToolkitViewTab = document.querySelector("#internship-toolkit-view-tab");
const internshipToolkitWorkspace = document.querySelector("#internship-toolkit-workspace");
const previousPage = document.querySelector("#previous-page");
const nextPage = document.querySelector("#next-page");
const pageLabel = document.querySelector("#page-label");
const recordsPagination = document.querySelector("#records-pagination");
const exportButton = document.querySelector("#export-submissions");
const submissionDialog = document.querySelector("#submission-dialog");
const submissionDetail = document.querySelector("#submission-detail");
const detailStatus = document.querySelector("#detail-status");
const detailTitle = document.querySelector("#detail-title");
const detailEyebrow = document.querySelector("#detail-eyebrow");

const state = {
  csrfToken: "",
  page: 1,
  pages: 1,
  view: "people",
  currentRecordId: "",
  filterOptions: {},
  contactImportFile: null,
  ledgerPage: 1,
  ledgerPages: 1,
  ledgerImportFile: null,
  ledgerImportRows: [],
  selectedLedgerImportRows: new Set(),
  ledgerEditingEntryId: "",
  ledgerImportResult: null,
  ledgerEntries: new Map(),
  ledgerCategories: { paymentTypes: [], expenseCategories: [], budgetCategories: [] },
  selectedPersonIds: new Set(),
  ledgerReceiptEntryId: "",
  ledgerReceiptFileCount: 0,
  ledgerReceiptLimits: { maxFiles: 20, maxFileBytes: 10 * 1024 * 1024 },
  ledgerReceiptUploading: false,
  lastDataRefreshAt: 0,
  portalUpdateCheckPending: false,
  resumeRefreshPending: false,
  expandedPersonId: "",
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localDateFromValue(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]) ? date : null;
}

function formatDate(value, includeTime = true) {
  if (!value) return "Not recorded";
  const date = includeTime ? new Date(value) : localDateFromValue(value) || new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-US", includeTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" }).format(date);
}

function titleCase(value) {
  return String(value || "").replace(/[_-]+/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

const CONTACT_TYPE_LABELS = {
  prospective_traveler: "Prospective Traveler",
  traveler: "Traveler",
  leader: "Leader",
  donor: "Donor",
  potential_donor: "Potential Donor",
  newsletter: "Newsletter",
  board_member: "Board Member",
  portal_access: "Portal Access",
  ministry_contact: "Ministry Contact",
  staff: "Hope Sojourns Staff",
  volunteer: "Volunteer",
  other: "Other",
};

function contactTypeLabel(value) {
  return CONTACT_TYPE_LABELS[value] || titleCase(value);
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function setBusy(button, busy, busyText) {
  if (!button) return;
  if (busy) {
    button.dataset.originalText = button.textContent;
    button.textContent = busyText;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}

function reloadAdminPortal(revision = "") {
  try {
    if (revision) sessionStorage.setItem(ADMIN_UPDATE_ATTEMPT_KEY, revision);
  } catch {
    /* A private browser session may disable session storage. */
  }
  const url = new URL(window.location.href);
  url.searchParams.set("portalRefresh", Date.now().toString());
  window.location.replace(url);
}

async function checkForAdminPortalUpdate() {
  if (state.portalUpdateCheckPending) return false;
  state.portalUpdateCheckPending = true;
  try {
    const response = await fetch(`${ADMIN_VERSION_URL}?fresh=${Date.now()}`, {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!response.ok) return false;
    const manifest = await response.json();
    const revision = String(manifest.revision || "").trim();
    if (!revision || revision === ADMIN_BUILD) {
      try { sessionStorage.removeItem(ADMIN_UPDATE_ATTEMPT_KEY); } catch { /* Storage is optional. */ }
      return false;
    }
    let attemptedRevision = "";
    try { attemptedRevision = sessionStorage.getItem(ADMIN_UPDATE_ATTEMPT_KEY) || ""; } catch { /* Storage is optional. */ }
    if (attemptedRevision === revision) return false;
    reloadAdminPortal(revision);
    return true;
  } catch {
    return false;
  } finally {
    state.portalUpdateCheckPending = false;
  }
}

async function refreshAdminAfterResume() {
  if (state.resumeRefreshPending) return;
  state.resumeRefreshPending = true;
  try {
    if (await checkForAdminPortalUpdate()) return;
    const dataIsStale = Date.now() - state.lastDataRefreshAt >= ADMIN_RESUME_REFRESH_AFTER_MS;
    if (!dashboardPanel.hidden && dataIsStale) await loadRecords();
  } catch {
    /* Existing load and session handlers present any actionable error. */
  } finally {
    state.resumeRefreshPending = false;
  }
}

function resetPasswordVisibility(container) {
  container.querySelectorAll("[data-password-toggle]").forEach(button => {
    const input = document.querySelector(`#${button.getAttribute("aria-controls")}`);
    if (!input) return;
    input.type = "password";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", button.getAttribute("aria-label").replace(/^Hide /, "Show "));
  });
}

async function api(path, options = {}) {
  const method = options.method || "GET";
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;
  headers.set("Accept", "application/json");
  if (options.body !== undefined && !isFormData) headers.set("Content-Type", "application/json");
  if (method !== "GET" && path !== "/login" && state.csrfToken) headers.set("X-CSRF-Token", state.csrfToken);
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: "same-origin",
    cache: method === "GET" || method === "HEAD" ? "no-store" : "default",
    body: options.body === undefined ? undefined : isFormData ? options.body : JSON.stringify(options.body),
  });
  let result = {};
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try { result = await response.json(); window.HSPhones?.records(result); } catch { result = {}; }
  }
  if (!response.ok) {
    if (response.status === 401 && path !== "/login") showLogin("Your session ended. Sign in again.");
    const error = new Error(result.error || "The portal could not complete that request.");
    error.status = response.status;
    error.code = result.code;
    throw error;
  }
  return { result, response };
}

async function apiDownload(path, options = {}) {
  const method = options.method || "GET";
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;
  headers.set("Accept", "application/octet-stream, application/zip, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json");
  if (method !== "GET" && state.csrfToken) headers.set("X-CSRF-Token", state.csrfToken);
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: "same-origin",
    cache: method === "GET" || method === "HEAD" ? "no-store" : "default",
    body: options.body === undefined ? undefined : isFormData ? options.body : JSON.stringify(options.body),
  });
  if (!response.ok) {
    let result = {};
    try { result = await response.json(); window.HSPhones?.records(result); } catch { result = {}; }
    if (response.status === 401) showLogin("Your session ended. Sign in again.");
    const error = new Error(result.error || "The portal could not prepare that download.");
    error.status = response.status;
    error.code = result.code;
    throw error;
  }
  const disposition = response.headers.get("content-disposition") || "";
  const fileName = disposition.match(/filename="([^"]+)"/i)?.[1] || options.fileName || "Hope-Sojourns-Download";
  return { blob: await response.blob(), fileName };
}

function saveDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value || 0));
}

function restoreRememberMePreference() {
  try {
    loginForm.elements.rememberMe.checked = localStorage.getItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY) === "true";
    if (loginForm.elements.rememberMe.checked && !loginForm.elements.username.value) loginForm.elements.username.value = localStorage.getItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY + "-username") || "";
  } catch {
    /* Browser storage is optional; the checkbox still works for the current sign-in. */
  }
}

function saveRememberMePreference(rememberMe) {
  try {
    if (rememberMe) {
      localStorage.setItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY, "true");
      localStorage.setItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY + "-username", loginForm.elements.username.value.trim());
    } else {
      localStorage.removeItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY);
      localStorage.removeItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY + "-username");
    }
  } catch {
    /* Browser storage is optional; the server session remains authoritative. */
  }
}

function showLogin(message = "") {
  window.HSMmtNav?.unmount();
  state.csrfToken = "";
  document.body.classList.remove("admin-authenticated");
  authLoadingPanel.hidden = true;
  globalSidebar.hidden = true;
  globalSidebarToggle.hidden = true;
  dashboardPanel.hidden = true;
  loginPanel.hidden = false;
  loginStatus.textContent = message;
  restoreRememberMePreference();
  if (submissionDialog.open) submissionDialog.close();
  if (contactImportDialog.open) contactImportDialog.close();
  if (changePasswordDialog.open) changePasswordDialog.close();
  if (ledgerEntryDialog.open) ledgerEntryDialog.close();
  if (ledgerImportDialog.open) ledgerImportDialog.close();
  accountMenu.open = false;
  resetPasswordVisibility(loginForm);
  if (ledgerReceiptDialog.open) ledgerReceiptDialog.close();
  loginForm.elements.username.focus();
}

function requestedAdminView() {
  const viewsByHash = {
    "#requests": "requests",
    "#ledger": "ledger",
    "#income": "ledger",
    "#expenses": "ledger",
    "#ministries": "ministries",
    "#people": "people",
    "#grid": "grid",
    "#teams": "teams",
    "#internship-toolkit": "internship-toolkit",
    "#csm-inbox": "csm-inbox",
  };
  return viewsByHash[window.location.hash.toLowerCase()] || "people";
}

function consumeAdminNavigationIntent() {
  try {
    const shouldResume = sessionStorage.getItem(ADMIN_NAVIGATION_SESSION_KEY) === "true";
    sessionStorage.removeItem(ADMIN_NAVIGATION_SESSION_KEY);
    return shouldResume;
  } catch {
    return false;
  }
}

function showDashboard(session) {
  window.MmtUser=session.user;
  if(session.user?.consolidated_portal&&!session.user.memberships?.hs?.enabled&&!session.user.must_change_password){location.href='/admin/csm/';return;}
  if(!document.querySelector('script[data-mmt-session]')){const script=document.createElement('script');script.src='/admin/mmt-session.js?v=2026-11-16.outreach1';script.dataset.mmtSession='true';document.head.append(script);}
  if(session.user?.must_change_password){location.href="/admin/account/#password";return;}
  if(session.user?.volunteer_only){location.href="/admin/volunteer/";return;}
  if(session.user&&!session.user.is_admin&&session.user.permissions.contacts==='blocked'){location.href="/admin/account/";return;}
  state.csrfToken = session.csrfToken;
  document.body.classList.add("admin-authenticated");
  authLoadingPanel.hidden = true;
  globalSidebar.hidden = false;
  globalSidebarToggle.hidden = false;
  loginPanel.hidden = true;
  dashboardPanel.hidden = false;
  loginStatus.textContent = "";
  document.querySelector("#dashboard-title").focus?.();
  if (location.hash === "#income" || location.hash === "#expenses") ledgerFilters.elements.entryType.value = location.hash === "#income" ? "income" : "expense";
  switchView(requestedAdminView());
  const linkedPerson=new URLSearchParams(location.search).get("person");
  if(linkedPerson && /^[0-9a-f-]{36}$/i.test(linkedPerson)){history.replaceState(null,"","/admin/#people");openPerson(linkedPerson);}
  const linkedMinistry=new URLSearchParams(location.search).get('ministry');
  if(linkedMinistry&&/^[0-9a-f-]{36}$/i.test(linkedMinistry)){history.replaceState(null,'','/admin/#ministries');openMinistry(linkedMinistry);}
  if (location.hash === "#settings") openAdminSettings();
}

function loadSidebarPreference() {
  try { return localStorage.getItem(ADMIN_SIDEBAR_KEY) === "true"; } catch { return false; }
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle("admin-sidebar-collapsed", collapsed);
  globalSidebarToggle.setAttribute("aria-expanded", String(!collapsed));
  globalSidebarToggle.querySelector("[data-sidebar-toggle-label]").textContent = collapsed ? "Show menu" : "Hide menu";
  try { localStorage.setItem(ADMIN_SIDEBAR_KEY, String(collapsed)); } catch { /* Storage is optional. */ }
}

function initializeAdminSidebar() {
  setSidebarCollapsed(loadSidebarPreference());
  globalSidebarToggle.addEventListener("click", () => setSidebarCollapsed(!document.body.classList.contains("admin-sidebar-collapsed")));
  globalSidebar.querySelectorAll("[data-admin-sidebar-view]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      const view = link.dataset.adminSidebarView;
      if (view === "ledger") ledgerFilters.elements.entryType.value = link.dataset.ledgerKind || "";
      window.history.replaceState(null, "", link.getAttribute("href"));
      switchView(view, true);
    });
  });
}

function updateSidebarSelection(view) {
  globalSidebar.querySelectorAll("[data-admin-sidebar-view]").forEach(link => {
    const active = link.dataset.adminSidebarView === view && (view !== "ledger" || (link.dataset.ledgerKind || "") === ledgerFilters.elements.entryType.value);
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function statusPill(status) {
  return element("span", `admin-status-pill admin-status-${status}`, titleCase(status));
}

function interestPill(interest) {
  const pill = element("span", "admin-interest-pill");
  pill.append(element("span", "", interest.kind === "internship" ? "Internship" : "Trip"));
  pill.append(document.createTextNode(` · ${interest.title}`));
  return pill;
}

function teamPill(team) {
  return element("span", "admin-interest-pill admin-team-pill", team.name);
}

function appendInterests(container, interests, limit = 3) {
  interests.slice(0, limit).forEach(item => {
    container.append(interestPill(item));
    container.append(statusPill(item.status));
  });
  if (interests.length > limit) container.append(element("span", "admin-interest-pill", `+${interests.length - limit} more`));
}

function setPersonCardExpanded(card, expanded) {
  const personId = card.dataset.personId || "";
  const expandButton = card.querySelector(".admin-person-expand-button");
  card.classList.toggle("is-expanded", expanded);
  card.querySelectorAll("[data-person-compact]").forEach(item => {
    item.hidden = expanded;
  });
  card.querySelectorAll("[data-person-expanded]").forEach(item => {
    item.hidden = !expanded;
  });
  expandButton.setAttribute("aria-expanded", String(expanded));
  expandButton.setAttribute("aria-label", (expanded ? "Collapse" : "Expand") + " contact summary for " + expandButton.dataset.personName);
  expandButton.textContent = expanded ? "−" : "+";
  if (expanded) state.expandedPersonId = personId;
  else if (state.expandedPersonId === personId) state.expandedPersonId = "";
}

function togglePersonCard(card) {
  const shouldExpand = !card.classList.contains("is-expanded");
  peopleList.querySelectorAll(".admin-person-card.is-expanded").forEach(openCard => {
    if (openCard !== card) setPersonCardExpanded(openCard, false);
  });
  setPersonCardExpanded(card, shouldExpand);
}

function personCompactField(label, value, className = "") {
  const field = element("span", ("admin-person-compact-field " + className).trim());
  field.dataset.personCompact = "";
  field.append(element("small", "admin-person-compact-label", label), element("span", "admin-person-compact-value", value));
  return field;
}

function renderPersonListHeading() {
  const heading = element("div", "admin-person-list-heading");
  heading.append(element("span", "", "Name"), contactColumnFilters.header("contactTypes", "Contact type"), contactColumnFilters.header("organization", "Organization"), element("span", "", "Phone number"));
  return heading;
}
function renderPersonCard(person) {
  const fullName = [person.firstName, person.lastName].join(" ");
  const card = element("article", "admin-request-card admin-person-card");
  card.dataset.personId = String(person.id);

  const identity = element("span", "admin-request-person");
  const nameRow = element("span", "admin-person-name-row");
  const nameButton = element("button", "admin-person-name-button");
  nameButton.type = "button";
  nameButton.setAttribute("aria-label", "View the complete contact record for " + fullName);
  nameButton.append(element("strong", "", fullName));
  nameButton.addEventListener("click", () => openPerson(person.id));
  const expandButton = element("button", "admin-person-expand-button", "+");
  expandButton.type = "button";
  expandButton.dataset.personName = fullName;
  expandButton.setAttribute("aria-expanded", "false");
  expandButton.setAttribute("aria-label", "Expand contact summary for " + fullName);
  expandButton.addEventListener("click", () => togglePersonCard(card));
  nameRow.append(contactSelectionBox(person), nameButton, expandButton);
  const expandedIdentity = element("span", "admin-person-expanded-identity");
  expandedIdentity.dataset.personExpanded = "";
  expandedIdentity.append(element("small", "", person.organization || "No organization recorded"));
  expandedIdentity.append(element("small", "", "Updated " + formatDate(person.latestActivityAt || person.updatedAt)));
  identity.append(nameRow, expandedIdentity);

  const contactTypes = (person.contactTypes || []).length
    ? person.contactTypes.map(contactTypeLabel).join(", ")
    : "Contact";
  const compactTypes = personCompactField("Contact type", contactTypes, "admin-person-compact-types");
  const compactOrganization = personCompactField("Organization", person.organization || "No organization recorded", "admin-person-compact-organization");
  const compactPhone = personCompactField("Phone number", person.phone || "No cell number", "admin-person-compact-phone");

  const contact = element("span", "admin-request-contact");
  contact.dataset.personExpanded = "";
  contact.append(element("span", "", person.email || "No email address"));
  contact.append(element("small", "", person.phone || "No cell number"));

  const interests = element("span", "admin-request-interests");
  interests.dataset.personExpanded = "";
  (person.contactTypes || []).slice(0, 3).forEach(type => interests.append(element("span", "admin-interest-pill", contactTypeLabel(type))));
  if (!(person.contactTypes || []).length) interests.append(element("span", "admin-interest-pill", "Contact"));
  if (person.languages?.length) interests.append(element("span", "admin-interest-pill", person.languages.join(", ")));

  const activity = element("span", "admin-person-activity");
  activity.dataset.personExpanded = "";
  activity.append(element("strong", "", plural(person.submissionCount, "request")));
  activity.append(element("small", "", person.replyCount ? plural(person.replyCount, "saved reply") : "No reply prepared"));
  activity.append(element('small','',person.lastEmailSentAt ? `Email sent ${formatDate(person.lastEmailSentAt)}` : 'No group email sent'));
  if(person.awaitingInterestId) expandedIdentity.append(interestReplyButton(person));

  const viewEverything = element("button", "admin-button admin-button-outline admin-person-view-all", "View everything");
  viewEverything.type = "button";
  viewEverything.dataset.personExpanded = "";
  viewEverything.setAttribute("aria-label", "View the complete contact record for " + fullName);
  viewEverything.addEventListener("click", () => openPerson(person.id));

  card.append(identity, compactTypes, compactOrganization, compactPhone, contact, interests, activity, viewEverything);
  setPersonCardExpanded(card, state.expandedPersonId === String(person.id));
  return card;
}
function renderSubmissionCard(submission) {
  const card = element("button", "admin-request-card");
  card.type = "button";
  card.setAttribute("aria-label", `Open request from ${submission.firstName} ${submission.lastName}`);
  card.addEventListener("click", () => openSubmission(submission.id));

  const person = element("span", "admin-request-person");
  person.append(element("strong", "", `${submission.firstName} ${submission.lastName}`));
  person.append(element("small", "", formatDate(submission.createdAt)));

  const contact = element("span", "admin-request-contact");
  contact.append(element("span", "", submission.email));
  contact.append(element("small", "", submission.phone || `Prefers ${titleCase(submission.contactPreference).toLowerCase()}`));

  const interests = element("span", "admin-request-interests");
  appendInterests(interests, submission.interests);

  const arrow = element("span", "admin-request-arrow", "→");
  arrow.setAttribute("aria-hidden", "true");
  arrow.append(element("small", "", submission.replyCount ? plural(submission.replyCount, "saved reply") : "Open request"));
  card.append(person, contact, interests, arrow);
  return card;
}

function gridCell(row, value, className = "") {
  const cell = element("td", className, value);
  row.append(cell);
  return cell;
}

function prepareResponsiveTable(table) {
  const labels = [...table.querySelectorAll("thead th")].map(heading => {
    const text = heading.textContent.trim();
    return text || (heading.querySelector('input[type="checkbox"]') ? "Select" : "Details");
  });
  table.querySelectorAll("tbody tr").forEach(row => {
    [...row.children].forEach((cell, index) => {
      if (cell.matches("td, th")) cell.dataset.columnLabel = labels[index] || "Details";
    });
  });
  table.classList.add("admin-responsive-table");
  return table;
}

function renderPeopleGridLegacy(people) {
  const table = element("table", "admin-data-grid");
  table.append(element("caption", "", "Filtered people records. Select a person's name to open their complete record."));
  const head = document.createElement("thead");
  const headingRow = document.createElement("tr");
  ["Name", "Organization", "Contact type", "Email", "Cell phone", "Languages", "Hope Sojourns area", "Trips", "Teams", "Latest activity", "Requests"].forEach(label => {
    const heading = element("th", "", label);
    heading.scope = "col";
    headingRow.append(heading);
  });
  head.append(headingRow);

  const body = document.createElement("tbody");
  people.forEach(person => {
    const row = document.createElement("tr");
    const nameCell = gridCell(row, "");
    const name = element("button", "admin-grid-name", `${person.firstName} ${person.lastName}`);
    name.type = "button";
    name.setAttribute("aria-label", `Open complete record for ${person.firstName} ${person.lastName}`);
    name.addEventListener("click", () => openPerson(person.id));
    nameCell.append(name);

    gridCell(row, person.organization || "—", person.organization ? "" : "admin-grid-muted");
    gridCell(row, (person.contactTypes || []).map(contactTypeLabel).join(", ") || "—", person.contactTypes?.length ? "" : "admin-grid-muted");
    const emailCell = gridCell(row, "");
    if (person.email) {
      const email = element("a", "admin-grid-email", person.email);
      email.href = `mailto:${person.email}`;
      emailCell.append(email);
    } else emailCell.append(element("span", "admin-grid-muted", "—"));
    gridCell(row, person.phone || "—", person.phone ? "" : "admin-grid-muted");
    gridCell(row, (person.languages || []).join(", ") || "—", person.languages?.length ? "" : "admin-grid-muted");
    gridCell(row, (person.areas || []).map(titleCase).join(", ") || "—", person.areas?.length ? "" : "admin-grid-muted");
    gridCell(row, (person.trips || []).map(trip => trip.title).join(", ") || "—", person.trips?.length ? "" : "admin-grid-muted");
    const teamsCell = gridCell(row, "");
    const teamList = element("div", "admin-request-interests");
    if (person.teams?.length) person.teams.forEach(team => teamList.append(teamPill(team)));
    else teamList.append(element("span", "admin-grid-muted", "Unassigned"));
    teamsCell.append(teamList);
    gridCell(row, formatDate(person.latestActivityAt || person.updatedAt));
    gridCell(row, String(person.submissionCount), "admin-grid-count");
    body.append(row);
  });
  table.append(head, body);
  return prepareResponsiveTable(table);
}

function selectedContactIds() {
  return [...state.selectedPersonIds];
}

function contactSelectionBox(person) {
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.className = 'admin-contact-select';
  box.checked = state.selectedPersonIds.has(person.id);
  box.dataset.contactSelect = person.id;
  box.setAttribute('aria-label', `Select ${person.firstName} ${person.lastName}`);
  box.addEventListener('change', () => {
    if (box.checked) state.selectedPersonIds.add(person.id);
    else state.selectedPersonIds.delete(person.id);
    document.querySelectorAll('[data-contact-select]').forEach(other => {
      if (other.dataset.contactSelect === person.id) other.checked = box.checked;
    });
    updateGridSelectionState();
  });
  return box;
}

function contactEmailButtons() {
  const emailApi = async (path, options) => (await api(path, options)).result;
  const actions = element('div', 'admin-contact-email-actions');
  const compose = element('button', 'admin-button admin-button-primary', 'Email selected contacts');
  compose.type = 'button';
  compose.dataset.requiresContactSelection = '';
  compose.dataset.contactEmail = '';
  compose.addEventListener('click', () => window.HSContactEmail.open(emailApi, selectedContactIds(), compose));
  const history = element('button', 'admin-button admin-button-outline', 'Email history');
  history.type = 'button';
  history.addEventListener('click', () => window.HSContactEmail.history(emailApi, history));
  actions.append(compose, history);
  return actions;
}

function confirmContactTypeChange(message, action) {
  return new Promise(resolve => {
    const dialog = element('dialog', 'admin-detail-dialog admin-password-dialog');
    dialog.setAttribute('aria-label', 'Confirm contact type change');
    const content = element('div', 'admin-detail-content');
    const form = element('form', 'admin-reply-form');
    form.method = 'dialog';
    const cancel = element('button', 'admin-button admin-button-quiet', 'Cancel');
    cancel.value = 'cancel'; cancel.autofocus = true;
    const confirm = element('button', 'admin-button admin-button-primary', action === 'add' ? 'Confirm add' : 'Confirm removal');
    confirm.value = 'confirm';
    form.append(element('h2', '', 'Confirm contact type change'), element('p', '', message), cancel, confirm);
    content.append(form); dialog.append(content); document.body.append(dialog);
    dialog.addEventListener('close', () => { const confirmed = dialog.returnValue === 'confirm'; dialog.remove(); resolve(confirmed); }, {once: true});
    dialog.showModal();
  });
}

function contactTypeBulkControls() {
  const group = element('div', 'admin-grid-bulk-group admin-contact-type-group');
  group.append(element('strong', '', 'Change contact type for selected contacts'));
  const label = element('label');
  label.append(element('span', '', 'Contact type'));
  const select = document.createElement('select');
  const placeholder = document.createElement('option');
  placeholder.value = ''; placeholder.textContent = 'Choose a contact type';
  select.append(placeholder);
  Object.entries(CONTACT_TYPE_LABELS).filter(([value]) => value !== 'portal_access')
    .sort((a, b) => a[1].localeCompare(b[1])).forEach(([value, text]) => {
      const option = document.createElement('option'); option.value = value; option.textContent = text;
      select.append(option);
    });
  label.append(select);
  const help = element('small', 'admin-grid-bulk-status', 'Other contact types are preserved. Portal Access is managed in Account settings. Up to 500 contacts per change.');
  const status = element('p', 'admin-form-status admin-grid-bulk-status');
  status.dataset.contactTypeStatus = '';
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  select.addEventListener('change', () => {
    help.textContent = select.value === 'volunteer'
      ? 'Adding or removing Volunteer also enables or disables Volunteer Portal access for linked accounts.'
      : 'Other contact types are preserved. Portal Access is managed in Account settings. Up to 500 contacts per change.';
  });
  const buttons = ['add', 'remove'].map(action => {
    const button = element('button', `admin-button ${action === 'add' ? 'admin-button-primary' : 'admin-button-outline'}`, `${action === 'add' ? 'Add' : 'Remove'} contact type`);
    button.type = 'button'; button.dataset.requiresContactSelection = ''; button.dataset.contactTypeEdit = '';
    button.addEventListener('click', async () => {
      const personIds = selectedContactIds(), contactType = select.value;
      if (!contactType) { status.textContent = 'Choose a contact type first.'; return; }
      if (!personIds.length || personIds.length > 500) { status.textContent = 'Select between 1 and 500 contacts at a time.'; return; }
      const verb = action === 'add' ? 'Add' : 'Remove', relation = action === 'add' ? 'to' : 'from';
      const accessNote = contactType === 'volunteer' ? ` This also ${action === 'add' ? 'enables' : 'disables'} Volunteer Portal access for linked accounts.` : '';
      const rowNote = state.view === 'grid' ? ' Unsaved spreadsheet row edits will be discarded when the list refreshes.' : '';
      if (!await confirmContactTypeChange(`${verb} ${contactTypeLabel(contactType)} ${relation} ${plural(personIds.length, 'selected contact')}? Other contact types will be preserved.${accessNote}${rowNote}`, action)) return;
      state.contactTypeBulkBusy = true;
      updateGridSelectionState();
      select.disabled = true; status.textContent = 'Updating contact types…';
      try {
        const { result } = await api('/contacts/bulk-types', {method: 'POST', body: {personIds, contactType, action}});
        const message = `${contactTypeLabel(contactType)} ${action === 'add' ? 'added to' : 'removed from'} ${plural(result.updated, 'contact')}. ${plural(result.unchanged, 'contact')} already ${action === 'add' ? 'had' : 'did not have'} this type.`;
        if (state.view === 'people') await loadPeople(); else await loadPeopleGrid();
        const savedStatus = (state.view === 'people' ? peopleList : peopleGrid).querySelector('[data-contact-type-status]');
        if (savedStatus) savedStatus.textContent = message;
        else status.textContent = message;
      } catch (error) { status.textContent = error.message; }
      finally {
        state.contactTypeBulkBusy = false;
        select.disabled = false; updateGridSelectionState();
      }
    });
    return button;
  });
  group.append(label, ...buttons, help, status);
  return group;
}

function renderContactEmailToolbar() {
  const toolbar = element('section', 'admin-grid-bulk-tools');
  toolbar.setAttribute('aria-label', 'Selected contacts');
  const heading = element('div', 'admin-grid-bulk-heading');
  const count = element('span', 'admin-selection-count');
  count.dataset.selectedContactCount = '';
  const clear = element('button', 'admin-button admin-button-quiet', 'Clear selection');
  clear.type = 'button';
  clear.addEventListener('click', () => {
    state.selectedPersonIds.clear();
    document.querySelectorAll('[data-contact-select]').forEach(box => { box.checked = false; });
    updateGridSelectionState();
  });
  const allLabel=element('label','admin-contact-select-all'),all=document.createElement('input');
  all.type='checkbox';all.dataset.selectVisibleContacts='';
  all.addEventListener('change',()=>{
    peopleList.querySelectorAll('[data-contact-select]').forEach(box=>{box.checked=all.checked;if(all.checked)state.selectedPersonIds.add(box.dataset.contactSelect);else state.selectedPersonIds.delete(box.dataset.contactSelect);});
    updateGridSelectionState();
  });
  allLabel.append(all,document.createTextNode('Select all visible contacts'));
  heading.append(element('strong', '', 'Selected contacts'), allLabel, count, clear);
  toolbar.append(heading, contactTypeBulkControls(), contactEmailButtons());
  queueMicrotask(updateGridSelectionState);
  return toolbar;
}

function updateGridSelectionState() {
  const count = state.selectedPersonIds.size;
  document.querySelectorAll("[data-selected-contact-count]").forEach(node => {
    node.textContent = plural(count, "contact");
  });
  document.querySelectorAll("[data-requires-contact-selection]").forEach(button => {
    button.disabled = count === 0;
    if ((button.hasAttribute('data-contact-email') || button.hasAttribute('data-contact-type-edit')) && window.MmtUser && !window.MmtUser.is_admin && window.MmtUser.permissions?.contacts !== 'edit') button.disabled = true;
    if (button.hasAttribute('data-contact-type-edit') && state.contactTypeBulkBusy) button.disabled = true;
  });
  document.querySelectorAll('[data-select-visible-contacts]').forEach(selectAll=>{
    const list=selectAll.closest('#people-list')||peopleGrid;
    const boxes=[...list.querySelectorAll('[data-contact-select]')],checked=boxes.filter(box=>box.checked).length;
    selectAll.checked=boxes.length>0&&checked===boxes.length;
    selectAll.indeterminate=checked>0&&checked<boxes.length;
    selectAll.disabled=!boxes.length;
  });
}

async function generateSelectedContactDocuments(kind, templateFile, taxYear, status, button) {
  const personIds = selectedContactIds();
  if (!personIds.length) throw new Error("Select at least one contact.");
  if (!(templateFile instanceof File)) throw new Error("Choose a Word .docx template.");
  const formData = new FormData();
  formData.set("file", templateFile);
  formData.set("personIds", JSON.stringify(personIds));
  formData.set("kind", kind);
  formData.set("taxYear", String(taxYear));
  setBusy(button, true, kind === "giving_statement" ? "Creating statements…" : "Creating letters…");
  status.textContent = "Preparing personalized Word documents…";
  try {
    const download = await apiDownload("/contacts/documents", { method: "POST", body: formData });
    saveDownload(download.blob, download.fileName);
    status.textContent = `${plural(personIds.length, "document")} created and downloaded in one ZIP file.`;
  } finally {
    setBusy(button, false);
    updateGridSelectionState();
  }
}

function renderContactGridToolbar(people) {
  const toolbar = element("section", "admin-grid-bulk-tools");
  const heading = element("div", "admin-grid-bulk-heading");
  const copy = element("div");
  copy.append(element("strong", "", "Selected contacts"), element("span", "", "Check contact rows to change contact types, send an email, update Last Contacted, or create personalized letters."));
  const count = element("span", "admin-selection-count");
  count.dataset.selectedContactCount = "";
  const clear = element("button", "admin-button admin-button-quiet", "Clear selection");
  clear.type = "button";
  clear.addEventListener("click", () => {
    state.selectedPersonIds.clear();
    document.querySelectorAll("[data-contact-select]").forEach(box => { box.checked = false; });
    updateGridSelectionState();
  });
  heading.append(copy, count, clear);

  const activity = element("div", "admin-grid-bulk-group");
  activity.append(element("strong", "", "Update Last Contacted for selected contacts"));
  const dateLabel = element("label");
  dateLabel.append(element("span", "", "Last Contacted"));
  const date = document.createElement("input");
  date.type = "date";
  date.value = localDateInputValue();
  dateLabel.append(date);
  const noteLabel = element("label", "admin-grid-note-field");
  noteLabel.append(element("span", "", "Last Contacted Notes (50 characters)"));
  const note = document.createElement("input");
  note.type = "text";
  note.maxLength = 50;
  note.placeholder = "Brief follow-up note";
  noteLabel.append(note);
  const update = element("button", "admin-button admin-button-primary", "Save Last Contacted for selected");
  update.type = "button";
  update.dataset.requiresContactSelection = "";
  const status = element("p", "admin-form-status admin-grid-bulk-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  update.addEventListener("click", async () => {
    if (!date.value) { status.textContent = "Choose a Last Contacted date."; return; }
    const personIds = selectedContactIds();
    if (!personIds.length) { status.textContent = "Check the contacts you want to update."; return; }
    if (personIds.length > 100) { status.textContent = "Select up to 100 contacts at a time."; return; }
    if (!window.confirm(`Replace Last Contacted with ${date.value} and ${note.value ? 'the entered notes' : 'blank notes'} for ${personIds.length} selected contact(s)? Unsaved row edits will be discarded when the list refreshes.`)) return;
    setBusy(update, true, "Updating…");
    status.textContent = "";
    try {
      const { result } = await api("/contacts/bulk-activity", {
        method: "POST",
        body: { personIds, lastContactedAt: date.value, lastContactedNote: note.value },
      });
      if (state.view === 'people') await loadPeople(); else await loadPeopleGrid();
      const savedStatus = (state.view === 'people' ? peopleList : peopleGrid).querySelector('.admin-grid-bulk-status');
      if (savedStatus) savedStatus.textContent = `${plural(result.updated, "contact")} updated with the selected Last Contacted date and notes.`;
    } catch (error) {
      status.textContent = error.message;
    } finally {
      setBusy(update, false);
      updateGridSelectionState();
    }
  });
  activity.append(dateLabel, noteLabel, update);

  const documents = element("div", "admin-grid-bulk-group admin-grid-document-group");
  documents.append(element("strong", "", "Create personalized documents"));
  const yearLabel = element("label");
  yearLabel.append(element("span", "", "Giving year"));
  const year = document.createElement("input");
  year.type = "number";
  year.min = "2000";
  year.max = "2200";
  year.value = String(new Date().getFullYear());
  yearLabel.append(year);
  const statement = element("button", "admin-button admin-button-primary", "Create giving statements");
  statement.type = "button";
  statement.dataset.requiresContactSelection = "";
  const templateLabel = element("label", "admin-grid-template-field");
  templateLabel.append(element("span", "", "Different Word template"));
  const template = document.createElement("input");
  template.type = "file";
  template.accept = ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  templateLabel.append(template, element("small", "", "Use fields such as [[GREETING_NAME]], [[FULL_NAME]], [[ADDRESS_LINE_1]], and [[LETTER_DATE]]."));
  const merge = element("button", "admin-button admin-button-outline", "Create from uploaded template");
  merge.type = "button";
  merge.dataset.requiresContactSelection = "";
  documents.append(yearLabel, statement, templateLabel, merge);

  statement.addEventListener("click", async () => {
    try {
      const response = await fetch("/admin/supplemental-documents/Hope-Sojourns-Giving-Statement-Template.docx", { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error("The Hope Sojourns giving-statement template could not be opened.");
      const file = new File([await response.blob()], "Hope-Sojourns-Giving-Statement-Template.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      await generateSelectedContactDocuments("giving_statement", file, Number(year.value), status, statement);
    } catch (error) {
      status.textContent = error.message;
    }
  });
  merge.addEventListener("click", async () => {
    try {
      await generateSelectedContactDocuments("mail_merge", template.files?.[0], Number(year.value), status, merge);
    } catch (error) {
      status.textContent = error.message;
    }
  });

  toolbar.append(heading, contactTypeBulkControls(), contactEmailButtons(), activity, documents, status);
  return toolbar;
}

function appendContactFollowUpCells(row, person) {
  const makeCell = () => { const c = element(row.tagName === 'TR' ? 'td' : 'div', 'admin-contact-follow-up'); row.append(c); return c; };
  const dateCell = makeCell();
  const notesCell = makeCell();
  const contactName = `${person.firstName} ${person.lastName}`;
  const date = document.createElement("input");
  date.type = "date";
  date.value = person.lastContactedAt?.slice(0, 10) || "";
  date.setAttribute("aria-label", `${contactName}: Last Contacted`);
  const notes = document.createElement("input");
  notes.type = "text";
  notes.maxLength = 50;
  notes.value = person.lastContactedNote || "";
  notes.placeholder = "Brief follow-up note (50 characters)";
  notes.setAttribute("aria-label", `${contactName}: Last Contacted Notes`);
  const save = element("button", "admin-button admin-button-outline", "Save contact update");
  save.type = "button";
  save.setAttribute("aria-label", `Save Last Contacted for ${contactName}`);
  const status = element("small", "admin-form-status");
  status.setAttribute("role", "status");
  const allowed = () => !window.MmtUser || window.MmtUser.is_admin || window.MmtUser.permissions?.contacts === 'edit';
  save.disabled = !allowed();
  date.disabled = notes.disabled = !allowed();
  [date, notes].forEach(input => input.addEventListener('input', () => { status.textContent = 'Unsaved changes'; }));
  save.addEventListener("click", async () => {
    if (!allowed()) return;
    if (!date.value || !date.checkValidity()) { status.textContent = "Choose a Last Contacted date."; date.focus(); return; }
    date.disabled = notes.disabled = true;
    setBusy(save, true, "Saving…");
    try {
      const { result } = await api('/contacts/bulk-activity', { method: 'POST', body: { personIds: [person.id], lastContactedAt: date.value, lastContactedNote: notes.value } });
      if (result.updated !== 1) throw new Error('This contact was not updated. Refresh the list and try again.');
      person.lastContactedAt = date.value;
      person.lastContactedNote = notes.value;
      status.textContent = "Saved.";
    } catch (error) { status.textContent = error.message; }
    finally { setBusy(save, false); date.disabled = notes.disabled = !allowed(); }
  });
  const dateLabel = element('label'); dateLabel.append(element('span', '', 'Last Contacted'), date);
  const notesLabel = element('label'); notesLabel.append(element('span', '', 'Last Contacted Notes'), notes);
  dateCell.append(dateLabel);
  notesCell.append(notesLabel, save, status);
}

function renderPeopleGrid(people) {
  const shell = element("div", "admin-grid-content");
  shell.append(renderContactGridToolbar(people));
  const table = element("table", "admin-data-grid");
  table.append(element("caption", "", "Filtered people records. Select contacts for bulk actions or select a person's name to open their complete record."));
  const head = document.createElement("thead");
  const headingRow = document.createElement("tr");
  const selectionHeading = element("th", "admin-grid-select-cell");
  selectionHeading.scope = "col";
  const selectAll = document.createElement("input");
  selectAll.type = "checkbox";
  selectAll.dataset.selectVisibleContacts = "";
  selectAll.setAttribute("aria-label", "Select all contacts visible on this page");
  selectAll.addEventListener("change", () => {
    people.forEach(person => {
      if (selectAll.checked) state.selectedPersonIds.add(person.id);
      else state.selectedPersonIds.delete(person.id);
    });
    table.querySelectorAll("[data-contact-select]").forEach(box => { box.checked = selectAll.checked; });
    updateGridSelectionState();
  });
  selectionHeading.append(selectAll);
  headingRow.append(selectionHeading);
  ["Name", "Organization", "Contact type", "Email", "Cell phone", "Languages", "Hope Sojourns area", "Trips", "Teams", "Last Contacted", "Last Contacted Notes", "Latest activity", "Requests"].forEach(label => {
    const heading = element("th", "", label);
    heading.scope = "col";
    headingRow.append(heading);
  });
  head.append(headingRow);

  const body = document.createElement("tbody");
  people.forEach(person => {
    const row = document.createElement("tr");
    const selectionCell = gridCell(row, "", "admin-grid-select-cell");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.selectedPersonIds.has(person.id);
    checkbox.dataset.contactSelect = person.id;
    checkbox.setAttribute("aria-label", `Select ${person.firstName} ${person.lastName}`);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) state.selectedPersonIds.add(person.id);
      else state.selectedPersonIds.delete(person.id);
      updateGridSelectionState();
    });
    selectionCell.append(checkbox);

    const nameCell = gridCell(row, "");
    const name = element("button", "admin-grid-name", `${person.firstName} ${person.lastName}`);
    name.type = "button";
    name.setAttribute("aria-label", `Open complete record for ${person.firstName} ${person.lastName}`);
    name.addEventListener("click", () => openPerson(person.id));
    nameCell.append(name);

    gridCell(row, person.organization || "—", person.organization ? "" : "admin-grid-muted");
    gridCell(row, (person.contactTypes || []).map(contactTypeLabel).join(", ") || "—", person.contactTypes?.length ? "" : "admin-grid-muted");
    const emailCell = gridCell(row, "");
    if (person.email) {
      const email = element("a", "admin-grid-email", person.email);
      email.href = `mailto:${person.email}`;
      emailCell.append(email);
    } else emailCell.append(element("span", "admin-grid-muted", "—"));
    gridCell(row, person.phone || "—", person.phone ? "" : "admin-grid-muted");
    gridCell(row, (person.languages || []).join(", ") || "—", person.languages?.length ? "" : "admin-grid-muted");
    gridCell(row, (person.areas || []).map(titleCase).join(", ") || "—", person.areas?.length ? "" : "admin-grid-muted");
    gridCell(row, (person.trips || []).map(trip => trip.title).join(", ") || "—", person.trips?.length ? "" : "admin-grid-muted");
    const teamsCell = gridCell(row, "");
    const teamList = element("div", "admin-request-interests");
    if (person.teams?.length) person.teams.forEach(team => teamList.append(teamPill(team)));
    else teamList.append(element("span", "admin-grid-muted", "Unassigned"));
    teamsCell.append(teamList);
    appendContactFollowUpCells(row, person);
    const activityCell = gridCell(row, "");
    activityCell.append(element("span", "", formatDate(person.latestActivityAt || person.updatedAt)));
    gridCell(row, String(person.submissionCount), "admin-grid-count");
    body.append(row);
  });
  table.append(head, body);
  const viewport = element("div", "admin-contact-grid-viewport");
  viewport.tabIndex = 0;
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", "Contact spreadsheet, scroll horizontally and vertically");
  viewport.append(table);
  shell.append(viewport);
  queueMicrotask(updateGridSelectionState);
  return shell;
}
function renderSummary(summary) {
  document.querySelector("#summary-submissions").textContent = summary.submissions || 0;
  document.querySelector("#summary-people").textContent = summary.people || 0;
  document.querySelector("#summary-interests").textContent = summary.interests || 0;
  document.querySelector("#summary-new").textContent = summary.new_interests || 0;
  document.querySelector("#summary-replies").textContent = summary.sent_replies || 0;
  document.querySelector("#summary-ministries").textContent = summary.ministries || 0;
}

function filterQuery() {
  const formData = new FormData(filterForm);
  const params = new URLSearchParams({ page: String(state.page), pageSize: "25" });
  for (const key of ["search", "status", "kind", "opportunity", "contactPreference", "replyState", "team", "contactType", "contactArea", "dateFrom", "dateTo", "sort"]) {
    const value = String(formData.get(key) || "").trim();
    if (value) params.set(key, value);
  }
  if (!params.has("sort")) params.set("sort", state.view === "people" ? "name_asc" : "newest");
  return params;
}

function populateOpportunityFilter(filterOptions = {}) {
  state.filterOptions = filterOptions;
  const opportunities = Array.isArray(filterOptions.opportunities) ? filterOptions.opportunities : [];
  const selected = opportunityFilter.value;
  const firstOption = element("option", "", "Every opportunity");
  firstOption.value = "";
  const groups = new Map();
  for (const opportunity of opportunities) {
    const kind = opportunity.kind === "internship" ? "Internships" : "Trips";
    if (!groups.has(kind)) {
      const group = document.createElement("optgroup");
      group.label = kind;
      groups.set(kind, group);
    }
    const option = element("option", "", opportunity.location
      ? `${opportunity.title} — ${opportunity.location}`
      : opportunity.title);
    option.value = opportunity.slug;
    groups.get(kind).append(option);
  }
  opportunityFilter.replaceChildren(firstOption, ...groups.values());
  if ([...opportunityFilter.options].some(option => option.value === selected)) opportunityFilter.value = selected;

  const selectedTeam = teamFilter.value;
  const everyTeam = element("option", "", "Every team");
  everyTeam.value = "";
  const unassigned = element("option", "", "Not assigned to a team");
  unassigned.value = "unassigned";
  const teamOptions = (Array.isArray(filterOptions.teams) ? filterOptions.teams : []).map(team => {
    const option = element("option", "", team.name);
    option.value = team.id;
    return option;
  });
  teamFilter.replaceChildren(everyTeam, unassigned, ...teamOptions);
  if ([...teamFilter.options].some(option => option.value === selectedTeam)) teamFilter.value = selectedTeam;

  const selectedType = contactTypeFilter.value;
  const everyType = element("option", "", "Every contact type");
  everyType.value = "";
  const contactTypes = (Array.isArray(filterOptions.contactTypes) ? filterOptions.contactTypes : []).map(type => {
    const option = element("option", "", type.label);
    option.value = type.value;
    return option;
  });
  contactTypeFilter.replaceChildren(everyType, ...contactTypes);
  if ([...contactTypeFilter.options].some(option => option.value === selectedType)) contactTypeFilter.value = selectedType;

  const selectedArea = contactAreaFilter.value;
  const everyArea = element("option", "", "Mission, intern, and corporate");
  everyArea.value = "";
  const contactAreas = (Array.isArray(filterOptions.contactAreas) ? filterOptions.contactAreas : []).map(area => {
    const option = element("option", "", area.label);
    option.value = area.value;
    return option;
  });
  contactAreaFilter.replaceChildren(everyArea, ...contactAreas);
  if ([...contactAreaFilter.options].some(option => option.value === selectedArea)) contactAreaFilter.value = selectedArea;

  const dateFrom = filterForm.elements.dateFrom;
  const dateTo = filterForm.elements.dateTo;
  if (filterOptions.earliestDate) {
    dateFrom.min = String(filterOptions.earliestDate).slice(0, 10);
    dateTo.min = String(filterOptions.earliestDate).slice(0, 10);
  }
  if (filterOptions.latestDate) {
    dateFrom.max = String(filterOptions.latestDate).slice(0, 10);
    dateTo.max = String(filterOptions.latestDate).slice(0, 10);
  }
}

function applyResultMeta(result, recordCount, unit, pluralUnit) {
  submissionsEmpty.hidden = recordCount > 0;
  renderSummary(result.summary);
  populateOpportunityFilter(result.filterOptions);
  state.page = result.pagination.page;
  state.pages = result.pagination.pages;
  pageLabel.textContent = `Page ${state.page} of ${state.pages}`;
  previousPage.disabled = state.page <= 1;
  nextPage.disabled = state.page >= state.pages;
  resultsCount.textContent = plural(result.pagination.total, unit, pluralUnit);
}

function applyListResult(result, records, renderCard, unit, pluralUnit) {
  const list = state.view === "people" ? peopleList : submissionsList;
  const content = records.map(renderCard);
  if (state.view === "people") {
    content.unshift(renderContactEmailToolbar(), renderContactAlphabet(records, content), renderPersonListHeading());
    if (!records.length) content.push(element("p", "admin-empty-state", "No contacts match these filters. Clear a column filter or use Clear all filters to start over."));
  }
  list.replaceChildren(...content);
  applyResultMeta(result, records.length, unit, pluralUnit);
}
function contactInitial(person) {
  return Array.from((person.lastName || "").trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleUpperCase())[0] || "";
}

function renderContactAlphabet(records, cards) {
  const nav = element("nav", "admin-contact-alphabet");
  nav.setAttribute("aria-label", "Jump to contacts by last name");
  const targets = new Map();
  records.forEach((person, index) => {
    const letter = contactInitial(person);
    if (/\p{L}/u.test(letter) && !targets.has(letter)) targets.set(letter, cards[index]);
  });
  [...targets.keys()].sort((a, b) => a.localeCompare(b)).forEach(letter => {
    const button = element("button", "admin-button admin-button-outline", letter);
    button.type = "button";
    button.setAttribute("aria-label", `Jump to last names beginning with ${letter}`);
    button.addEventListener("click", () => {
      const card = targets.get(letter);
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: "start", behavior: "instant" });
    });
    nav.append(button);
  });
  nav.hidden = !targets.size;
  return nav;
}
function csmMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value || 0));
}

function csmMeta(label, value) {
  const item = element("div");
  item.append(element("span", "", label), element("strong", "", value || "Not provided"));
  return item;
}

function csmInput(labelText, name, value, required = false) {
  const label = element("label");
  label.append(element("span", "", labelText));
  const input = document.createElement("input");
  input.name = name;
  input.value = value || "";
  input.required = required;
  label.append(input);
  return label;
}

function csmNameParts(displayName) {
  const parts = String(displayName || "").trim().split(/\s+/).filter(Boolean);
  return { firstName: parts.shift() || "", lastName: parts.join(" ") };
}

function csmApprovalBody(message) {
  if (message.direction !== "received") return {};
  if (message.matchedPerson?.id) return { personId: message.matchedPerson.id };
  const names = csmNameParts(message.displayName);
  return {
    donor: {
      firstName: names.firstName,
      lastName: names.lastName,
      email: message.party.email,
      phone: message.party.phone,
    },
  };
}

function renderCsmGivingSummary(summary = {}) {
  const year = Number(summary.year) || new Date().getFullYear();
  csmGivingYear.textContent = `${year} gross given`;
  csmNetYear.textContent = `${year} net received`;
  csmGrossReceived.textContent = csmMoney(summary.grossReceived);
  csmNetReceived.textContent = csmMoney(summary.netReceived);
  csmDonationCount.textContent = String(Number(summary.donations || 0));
  csmGiverCount.textContent = String(Number(summary.givers || 0));
}

const CSM_BANK_WITHDRAWAL_EVENT_CODES = new Set(["T0400", "T0401", "T0403"]);
function isCsmBankTransfer(message) { return CSM_BANK_WITHDRAWAL_EVENT_CODES.has(message?.transaction?.eventCode); }

function csmContactPicker(message) {
  const container = element("div", "admin-csm-person-select");
  const label = element("label");
  label.append(element("span", "", "Associate this gift with a contact"));
  const select = document.createElement("select");
  const create = element("option", "", "New contact — review details below");
  create.value = "";
  select.append(create);
  const people = new Map();
  const add = person => {
    if (people.has(person.id)) return;
    people.set(person.id, person);
    const option = element("option", "", `${person.firstName} ${person.lastName} · ${person.email || "No email"}${person.phone ? ` · ${person.phone}` : ""}`);
    option.value = person.id;
    select.append(option);
  };
  if (message.matchedPerson) add(message.matchedPerson);
  (message.candidates || []).forEach(person => add({id:person.id,firstName:person.first_name,lastName:person.last_name,email:person.email}));
  select.value = message.matchedPerson?.id || "";
  label.append(select);
  const searchLabel = element("label");
  searchLabel.append(element("span", "", "Find an existing contact"));
  const search = document.createElement("input");
  search.type = "search";
  search.placeholder = "Name, email, or phone";
  searchLabel.append(search);
  const button = element("button", "admin-button admin-button-quiet", "Search contacts");
  button.type = "button";
  const status = element("p", "admin-reply-help", "Search all contacts, including people who have not donated before. Selecting a contact links the gift and preserves their existing details.");
  status.setAttribute("role", "status");
  const distinctLabel = element("label", "admin-csm-new-contact-confirmation");
  const distinct = document.createElement("input");
  distinct.type = "checkbox";
  distinct.name = "confirmNewDonor";
  distinctLabel.append(distinct, document.createTextNode(" I verified this is a different person from the existing contacts. Create a new contact."));
  const update = () => {
    distinctLabel.hidden = !!select.value || !people.size;
    distinct.disabled = distinctLabel.hidden;
    distinct.required = !distinctLabel.hidden;
  };
  select.addEventListener("change", update);
  const find = async () => {
    const term = search.value.trim();
    if (!term) { status.textContent = "Enter a name, email, or phone to search."; return; }
    let searchTerm = term;
    if (/^[+().\d\s-]+$/.test(term)) {
      const digits = term.replace(/\D/g, "");
      if (digits.length >= 7) searchTerm = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
    }
    setBusy(button, true, "Searching…");
    try {
      const {result} = await api(`/people?search=${encodeURIComponent(searchTerm)}&page=1&pageSize=50&sort=name_asc`);
      (result.people || []).forEach(add);
      status.textContent = result.people?.length
        ? `${result.total || result.people.length} contacts found. Choose the correct person in “Associate this gift with a contact.”${result.total > 50 ? " Showing the first 50; narrow the search if needed." : ""}`
        : "No contacts found. Try another name, email, or phone before creating a new contact.";
      update();
    } catch (error) { status.textContent = error.message; }
    finally { setBusy(button, false); }
  };
  button.addEventListener("click", find);
  search.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); if (!button.disabled) find(); } });
  container.append(label, searchLabel, button, status, distinctLabel);
  update();
  return {container, select};
}

function renderCsmCard(message) {
  const bankTransfer = isCsmBankTransfer(message);
  const card = element("article", "admin-csm-card");
  const header = element("header");
  const heading = element("div");
  heading.append(element("h3", "", message.displayName));
  heading.append(element("span", "", `${bankTransfer ? "PayPal to bank transfer" : titleCase(message.direction)} · received by Hope ${formatDate(message.receivedAt)}`));
  const status = statusPill(message.status);
  header.append(heading, status, element("span", "admin-csm-amount", csmMoney(message.transaction.gross)));

  const meta = element("div", "admin-csm-meta");
  meta.append(
    csmMeta("Display Name", message.displayName),
    csmMeta(message.personalGift ? "Original gift date" : message.ledgerIncome ? "CSM payment date" : "PayPal date", formatDate(message.transaction.eventDate)),
    csmMeta("Item", message.transaction.itemName || message.transaction.itemId || "No item supplied"),
    csmMeta("Email", message.party.email || "Not supplied"),
  );
  card.append(header, meta);

  if (["pending", "needs_match", "failed"].includes(message.status)) {
    const form = element("form", "admin-csm-review");
    if(message.requiresDonorReview) form.append(element("p","admin-reply-help","Verify the actual donor. A shared email or different name requires individual review; family giving stays separate."));
    let personSelect = null;
    if (message.direction === "received") {
      const picker = csmContactPicker(message);
      personSelect = picker.select;
      form.append(picker.container);
      const names = csmNameParts(message.displayName);
      form.append(
        csmInput("First name", "firstName", names.firstName),
        csmInput("Last name", "lastName", names.lastName),
        csmInput("Email", "email", message.party.email),
        csmInput("Phone", "phone", message.party.phone),
      );
      const updateDonorFields = () => {
        for (const name of ["firstName", "lastName", "email", "phone"]) form.elements[name].disabled = !!personSelect.value;
      };
      personSelect.addEventListener("change", updateDonorFields);
      updateDonorFields();
    }
    const approve = element("button", "admin-button admin-button-primary", message.direction === "received" ? "Approve gift" : bankTransfer ? "Approve transfer" : "Approve sent payment");
    approve.type = "submit";
    form.append(approve);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      setBusy(approve, true, "Approving…");
      try {
        const formData = new FormData(form);
        const personId = personSelect?.value || "";
        const body = personId ? { personId, confirmDonor: true } : message.direction === "received" ? {
          confirmDonor: true,
          confirmNewDonor: formData.get("confirmNewDonor") === "on",
          donor: {
            firstName: formData.get("firstName"), lastName: formData.get("lastName"),
            email: formData.get("email"), phone: formData.get("phone"),
          },
        } : {};
        const { result } = await api(`/csm-inbox/${message.id}/approve`, { method: "POST", body });
        await loadCsmInbox();
        submissionsStatus.textContent = `${message.displayName} was approved.${result.createdPerson ? " A new donor was added to People." : ""}${window.HsGiftThanks.summary(result.thanks)}`;
      } catch (error) {
        submissionsStatus.textContent = error.message;
      } finally {
        setBusy(approve, false);
      }
    });
    card.append(form);

    const actions = element("div", "admin-csm-actions");
    const note = message.matchedPerson
      ? `Matched to ${message.matchedPerson.firstName} ${message.matchedPerson.lastName} by ${titleCase(message.matchMethod)}.`
      : message.direction === "received" ? "Confirm an existing donor or complete the new donor fields." : bankTransfer ? "This moves Hope Sojourns funds from PayPal to the shared CSM bank. It is not an expense and does not create a donor." : "Sent payments do not create donor records.";
    actions.append(element("span", message.status === "needs_match" ? "admin-csm-warning" : "", note));
    const deny = element("button", "admin-button admin-button-outline", "Deny");
    deny.type = "button";
    deny.addEventListener("click", async () => {
      const reason = window.prompt("Why should this transaction be denied?");
      if (!reason?.trim()) return;
      setBusy(deny, true, "Denying…");
      try {
        await api(`/csm-inbox/${message.id}/deny`, { method: "POST", body: { reason } });
        submissionsStatus.textContent = `${message.displayName} was denied.`;
        await loadCsmInbox();
      } catch (error) {
        submissionsStatus.textContent = error.message;
      } finally {
        setBusy(deny, false);
      }
    });
    actions.append(deny);
    card.append(actions);
  } else {
    card.append(element("p", "", message.status === "approved"
      ? `${bankTransfer ? "Approved as an internal bank transfer" : "Approved into the Hope Sojourns ledger"}${message.matchedPerson ? ` for ${message.matchedPerson.firstName} ${message.matchedPerson.lastName}` : ""}.`
      : `Denied: ${message.decisionReason || "No reason recorded"}`));
  }

  if (message.callbackStatus === "failed") {
    const callback = element("div", "admin-csm-actions");
    callback.append(element("span", "admin-csm-warning", `CSM status update needs retry: ${message.callbackError || "Unknown error"}`));
    const retry = element("button", "admin-button admin-button-outline", "Retry CSM update");
    retry.type = "button";
    retry.addEventListener("click", async () => {
      setBusy(retry, true, "Retrying…");
      try { await api(`/csm-inbox/${message.id}/notify`, { method: "POST", body: {} }); await loadCsmInbox(); }
      catch (error) { submissionsStatus.textContent = error.message; }
      finally { setBusy(retry, false); }
    });
    callback.append(retry);
    card.append(callback);
  }
  if(message.personalGift){
    const p=message.personalGift,details=element("section","admin-csm-meta");
    details.append(csmMeta("Original donor",message.displayName),csmMeta("Method",p.method),csmMeta("Funds holder",p.receivedBy),csmMeta("Payment reference",p.reference),csmMeta("Designation",p.designation));
    details.append(csmMeta("Bank settlement",p.reviewOverride?.unsettledCents?"Pending clearance / "+csmMoney(p.reviewOverride.unsettledCents/100)+" unsettled":"Reconciled with recorded cleared transfers, fees or expenses"));
    if(p.reviewOverride)details.append(csmMeta("Early-forward explanation",p.reviewOverride.reason));
    for(const m of p.movements)details.append(csmMeta(m.kind+" · "+m.date,csmMoney(m.amountCents/100)+" · "+m.description+" · "+m.reference+(m.clearedDate?" · cleared "+m.clearedDate:"")));
    details.append(element("p","","Original payment and settlement evidence is retained in CSM Personally received gifts. Approval recognizes the donor's gift; it does not confirm a bank deposit or move money. Later bank clearance updates this same inbox record and does not create another donation. Any listed expenses are recorded once. No automatic thank-you is sent for personal gifts."));
    card.append(details);
  }
  if(message.ledgerIncome){
    const details = element("section", "admin-csm-meta");
    details.append(csmMeta("Source", "CSM Ledger income"), csmMeta("Payment method", message.ledgerIncome.paymentMethod || "Not recorded"), csmMeta("Payment reference", message.ledgerIncome.paymentReference || "Not recorded"));
    details.append(element("p", "", "This is the same contribution already recorded in CSM's shared-bank ledger. Approval adds the Hope Sojourns budget and donor view; it does not record another bank deposit."));
    card.append(details);
  }
  return card;
}

function updateCsmBadge(counts = {}) {
  const open = Number(counts.pending || 0) + Number(counts.needs_match || 0) + Number(counts.failed || 0);
  csmInboxBadge.textContent = String(open);
  approveAllCsmInboxButton.disabled = open === 0;
  approveAllCsmInboxButton.textContent = open
    ? `Approve all awaiting (${open})` : "All transactions reviewed";
  return open;
}

async function loadCsmInbox() {
  submissionsStatus.textContent = "Loading payment transactions…";
  csmInboxList.setAttribute("aria-busy", "true");
  try {
    const { result } = await api(`/csm-inbox?status=${encodeURIComponent(csmInboxFilter.value)}`);
    renderCsmGivingSummary(result.givingSummary);
    const cards = result.messages.map(renderCsmCard);
    if (!cards.length) {
      const empty = element("article", "admin-csm-card");
      empty.append(element("h3", "", "No transactions in this view"), element("p", "", "New payment transactions will appear here for review."));
      cards.push(empty);
    }
    csmInboxList.replaceChildren(...cards);
    const open = updateCsmBadge(result.counts);
    resultsCount.textContent = plural(result.messages.length, "transaction");
    submissionsStatus.textContent = open ? `${plural(open, "transaction")} awaiting review.` : "The payment inbox is clear.";
  } catch (error) {
    if (error.status !== 401) submissionsStatus.textContent = error.message;
  } finally {
    csmInboxList.removeAttribute("aria-busy");
  }
}

async function approveAllCsmInbox() {
  if (approveAllCsmInboxButton.disabled) return;
  const originalText = approveAllCsmInboxButton.textContent;
  let latestCounts = null;
  let reloaded = false;
  approveAllCsmInboxButton.disabled = true;
  approveAllCsmInboxButton.setAttribute("aria-busy", "true");
  try {
    let { result: page } = await api("/csm-inbox?status=open");
    latestCounts = page.counts;
    const total = Number(page.counts?.pending || 0)
      + Number(page.counts?.needs_match || 0) + Number(page.counts?.failed || 0);
    if (!total) {
      await loadCsmInbox();
      reloaded = true;
      return;
    }
    const confirmed = window.confirm(
      `Approve all ${total} awaiting Hope Sojourns transactions? Received gifts will be linked to an existing Person or create a new donor in People. Sent payments and bank transfers will not create People.`,
    );
    if (!confirmed) return;

    const processed = new Set();
    const failures = [];
    let approved = 0;
    let createdPeople = 0;
    let thanksNeedingAttention = 0;
    while (processed.size < 5000) {
      const messages = page.messages.filter(message => !processed.has(message.id));
      if (!messages.length) break;
      for (const message of messages) {
        processed.add(message.id);
        approveAllCsmInboxButton.textContent = `Approving ${Math.min(processed.size, total)} of ${total}…`;
        try {
          if(message.requiresDonorReview) throw new Error("Review this gift individually and confirm the actual donor.");
          const { result } = await api(`/csm-inbox/${message.id}/approve`, {
            method: "POST",
            body: csmApprovalBody(message),
          });
          approved += 1;
          if (result.createdPerson) createdPeople += 1;
          thanksNeedingAttention += (result.thanks||[]).filter(t=>!['sent','captured'].includes(t.status)).length;
        } catch (error) {
          failures.push({ name: message.displayName, error: error.message || "Approval failed" });
        }
      }
      ({ result: page } = await api("/csm-inbox?status=open"));
      latestCounts = page.counts;
    }

    await loadCsmInbox();
    reloaded = true;
    const remaining = Number(csmInboxBadge.textContent || 0);
    submissionsStatus.textContent = [
      `${approved} transaction${approved === 1 ? "" : "s"} approved.`,
      createdPeople ? `${createdPeople} new donor${createdPeople === 1 ? "" : "s"} added to People.` : "",
      thanksNeedingAttention ? `${thanksNeedingAttention} thank-you emails need attention in the Ledger.` : "",
      remaining ? `${remaining} transaction${remaining === 1 ? "" : "s"} still need attention.` : "The queue is clear.",
    ].filter(Boolean).join(" ");
  } catch (error) {
    submissionsStatus.textContent = error.message || "The awaiting transactions could not be approved.";
  } finally {
    approveAllCsmInboxButton.removeAttribute("aria-busy");
    if (!reloaded && latestCounts) updateCsmBadge(latestCounts);
    else if (!reloaded) approveAllCsmInboxButton.textContent = originalText;
    approveAllCsmInboxButton.disabled = Number(csmInboxBadge.textContent || 0) === 0;
  }
}

async function refreshCsmBadge() {
  try {
    const { result } = await api("/csm-inbox?status=open");
    updateCsmBadge(result.counts);
  } catch { /* The current workspace still remains usable. */ }
}

function viewCsmDonors() {
  filterForm.reset();
  if (![...contactTypeFilter.options].some(option => option.value === "donor")) {
    const option = element("option", "", "Donor");
    option.value = "donor";
    contactTypeFilter.append(option);
  }
  contactTypeFilter.value = "donor";
  filterForm.elements.sort.value = "newest";
  switchView("people", true);
}

let peopleLoadVersion = 0;
let peopleColumnResult = null;
const contactColumnFilters = window.HSContactColumnFilters.create(renderFilteredPeople, contactTypeLabel);
filterForm.addEventListener("reset", () => contactColumnFilters.reset());
function renderFilteredPeople() {
  if (!peopleColumnResult) return;
  const people = contactColumnFilters.filter();
  applyListResult({ ...peopleColumnResult, pagination: { ...peopleColumnResult.pagination, page: 1, pages: 1, total: people.length } }, people, renderPersonCard, "person", "people");
  submissionsEmpty.hidden = true;
  recordsPagination.hidden = true;
}
async function loadPeople() {
  const version = ++peopleLoadVersion;
  submissionsStatus.textContent = "Loading people…";
  peopleList.setAttribute("aria-busy", "true");
  try {
    const query = filterQuery();
    query.set("page", "1");
    query.set("pageSize", "50");
    const { result } = await api(`/people?${query}`);
    const people = [...result.people];
    for (let page = 2; page <= result.pagination.pages; page++) {
      if (version !== peopleLoadVersion || state.view !== "people") return;
      query.set("page", String(page));
      const { result: next } = await api(`/people?${query}`);
      people.push(...next.people);
    }
    if (version !== peopleLoadVersion || state.view !== "people") return;
    const uniquePeople = [...new Map(people.map(person => [person.id, person])).values()];
    peopleColumnResult = result;
    contactColumnFilters.setRecords(uniquePeople);
    renderFilteredPeople();
    recordsPagination.hidden = true;
    submissionsStatus.textContent = "";
  } catch (error) {
    if (version === peopleLoadVersion && state.view === "people" && error.status !== 401) submissionsStatus.textContent = error.message;
  } finally {
    if (version === peopleLoadVersion) peopleList.removeAttribute("aria-busy");
  }
}

async function loadSubmissions() {
  submissionsStatus.textContent = "Loading requests…";
  submissionsList.setAttribute("aria-busy", "true");
  try {
    const { result } = await api(`/submissions?${filterQuery()}`);
    applyListResult(result, result.submissions, renderSubmissionCard, "request", "requests");
    const manage = element('button','admin-button admin-button-primary','Manage inquiries & future-interest lists');
    manage.type='button';manage.onclick=()=>window.HSInquiries.list(api,openSubmission);submissionsList.prepend(manage);
    const inquiryId=new URLSearchParams(location.search).get('inquiry');
    if(inquiryId){history.replaceState(null,'','/admin/#requests');openSubmission(inquiryId);}
    submissionsStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) submissionsStatus.textContent = error.message;
  } finally {
    submissionsList.removeAttribute("aria-busy");
  }
}

async function loadPeopleGrid() {
  submissionsStatus.textContent = "Loading spreadsheet…";
  peopleGrid.setAttribute("aria-busy", "true");
  try {
    const { result } = await api(`/people?${filterQuery()}`);
    peopleGrid.replaceChildren(renderPeopleGrid(result.people));
    applyResultMeta(result, result.people.length, "person", "people");
    submissionsStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) submissionsStatus.textContent = error.message;
  } finally {
    peopleGrid.removeAttribute("aria-busy");
  }
}

function renderTeamCard(team) {
  const card = element("article", "admin-team-card");
  const header = element("header");
  header.append(element("h3", "", team.name), statusPill(team.status));
  const description = element("p", "", team.description || "No team description has been added yet.");
  const footer = element("footer");
  const activity = element("span", "", `${plural(team.memberCount, "member")} · ${team.latestAssignmentAt ? `Updated ${formatDate(team.latestAssignmentAt, false)}` : "Ready for applicants"}`);
  const open = element("button", "admin-button admin-button-outline", "View team");
  open.type = "button";
  open.addEventListener("click", () => openTeam(team.id));
  footer.append(activity, open);
  card.append(header, description, footer);
  return card;
}

async function loadTeams() {
  submissionsStatus.textContent = "Loading teams…";
  teamsList.setAttribute("aria-busy", "true");
  try {
    const { result } = await api("/teams");
    teamsList.replaceChildren(...result.teams.map(renderTeamCard));
    if (!result.teams.length) {
      const empty = element("article", "admin-team-card");
      empty.append(element("h3", "", "No teams yet"), element("p", "", "Create the first team above, then assign applicants from their records."));
      teamsList.append(empty);
    }
    resultsCount.textContent = plural(result.teams.length, "team");
    submissionsStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) submissionsStatus.textContent = error.message;
  } finally {
    teamsList.removeAttribute("aria-busy");
  }
}

function renderMinistryCard(ministry) {
  const card = element("article", "admin-team-card admin-ministry-card");
  const header = element("header");
  header.append(element("h3", "", ministry.name), statusPill(ministry.status));
  const location = [ministry.city, ministry.region, ministry.country].filter(Boolean).join(", ");
  const description = element("p", "", ministry.description || "No ministry description has been added yet.");
  const footer = element("footer");
  const activity = element("span", "", `${plural(ministry.contactCount, "contact")} · ${plural(ministry.opportunityCount, "trip")} · ${location || "Location not recorded"}`);
  const open = element("button", "admin-button admin-button-outline", "View ministry");
  open.type = "button";
  open.addEventListener("click", () => openMinistry(ministry.id));
  footer.append(activity, open);
  card.append(header, description, footer);
  return card;
}

async function loadMinistries() {
  submissionsStatus.textContent = "Loading ministries…";
  ministriesList.setAttribute("aria-busy", "true");
  try {
    const { result } = await api("/ministries");
    ministriesList.replaceChildren(...result.ministries.map(renderMinistryCard));
    if (!result.ministries.length) {
      const empty = element("article", "admin-team-card");
      empty.append(element("h3", "", "No ministries yet"), element("p", "", "Create the first ministry above, then connect contacts and trips."));
      ministriesList.append(empty);
    }
    resultsCount.textContent = plural(result.ministries.length, "ministry", "ministries");
    submissionsStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) submissionsStatus.textContent = error.message;
  } finally {
    ministriesList.removeAttribute("aria-busy");
  }
}

function ledgerFilterQuery() {
  const formData = new FormData(ledgerFilters);
  const params = new URLSearchParams({ page: String(state.ledgerPage), pageSize: "50" });
  for (const key of ["search", "year", "entryType", "sourceType"]) {
    const value = String(formData.get(key) || "").trim();
    if (value) params.set(key, value);
  }
  return params;
}

function populateDatalist(list, values) {
  list.replaceChildren(...(values || []).map(value => {
    const option = document.createElement("option");
    option.value = value;
    return option;
  }));
}

function applyLedgerCategories(categories = {}) {
  state.ledgerCategories = categories;
  populateDatalist(ledgerPaymentTypes, categories.paymentTypes);
  populateDatalist(ledgerExpenseCategories, categories.expenseCategories);
  populateDatalist(ledgerBudgetCategories, categories.budgetCategories);
}

function ledgerSourceLabel(value) {
  return value === "csm" ? "ChristianSteps / PayPal" : value === "import" ? "Spreadsheet" : "Manual";
}

function ledgerEntryType(entry) { return entry.accountingClass === "internal_transfer" ? "transfer" : entry.entryType; }

function renderLedgerTableLegacy(entries) {
  if (!entries.length) {
    const empty = element("article", "admin-empty-state");
    empty.append(element("h3", "", "No ledger entries match these filters"), element("p", "", "Clear the filters, import a spreadsheet, or add the first manual entry."));
    return empty;
  }
  const table = element("table", "admin-data-grid admin-ledger-table");
  table.append(element("caption", "", "Filtered Hope Sojourns income and expense ledger."));
  const head = document.createElement("thead");
  const heading = document.createElement("tr");
  ["Date", "Type", "Amount", "Name", "Payment", "Expense category", "Budget category", "Source", "Note"].forEach(label => {
    const cell = element("th", "", label);
    cell.scope = "col";
    heading.append(cell);
  });
  head.append(heading);
  const body = document.createElement("tbody");
  entries.forEach(entry => {
    const displayType = ledgerEntryType(entry);
    const row = document.createElement("tr");
    gridCell(row, formatDate(entry.transactionDate, false));
    const type = gridCell(row, titleCase(displayType), `admin-ledger-type admin-ledger-type-${displayType}`);
    type.dataset.label = displayType;
    gridCell(row, formatMoney(entry.amount), "admin-ledger-amount");
    gridCell(row, entry.name || "—", entry.name ? "" : "admin-grid-muted");
    gridCell(row, entry.paymentType);
    gridCell(row, entry.expenseCategory || "—", entry.expenseCategory ? "" : "admin-grid-muted");
    gridCell(row, entry.budgetCategory);
    const source = gridCell(row, ledgerSourceLabel(entry.sourceType));
    if (entry.sourceFileName) source.append(element("small", "", `${entry.sourceFileName}${entry.sourceRowNumber ? ` · row ${entry.sourceRowNumber}` : ""}`));
    gridCell(row, entry.note || "—", entry.note ? "" : "admin-grid-muted");
    body.append(row);
  });
  table.append(head, body);
  return prepareResponsiveTable(table);
}

function renderLedgerTable(entries) {
  state.ledgerEntries = new Map(entries.map(entry => [entry.id, entry]));
  if (!entries.length) {
    const empty = element("article", "admin-empty-state");
    empty.append(element("h3", "", "No ledger entries match these filters"), element("p", "", "Clear the filters, import a spreadsheet, or add the first manual entry."));
    return empty;
  }
  const table = element("table", "admin-data-grid admin-ledger-table");
  table.append(element("caption", "", "Filtered Hope Sojourns income and expense ledger."));
  const head = document.createElement("thead");
  const heading = document.createElement("tr");
  ["Date", "Name / purpose", "Category / program", "Payment / source", "Amount", "Receipts", "Actions"].forEach(label => {
    const cell = element("th", "", label);
    cell.scope = "col";
    heading.append(cell);
  });
  head.append(heading);
  const body = document.createElement("tbody");
  entries.forEach(entry => {
    const displayType = ledgerEntryType(entry);
    const row = document.createElement("tr");
    gridCell(row, formatDate(entry.transactionDate, false));
    const party = gridCell(row, '');
    party.append(element('strong', '', entry.name || 'No name recorded'));
    party.append(element('small', '', entry.note || titleCase(String(entry.transactionPurpose || 'general').replaceAll('_', ' '))));
    const details = element('details', 'admin-ledger-details');
    details.append(element('summary', '', 'Full record'));
    const fields = [
      ['Type', titleCase(displayType)], ['Purpose', titleCase(String(entry.transactionPurpose || 'general').replaceAll('_', ' '))],
      ['Charitable portion', formatMoney(entry.charitableAmount || 0)], ['Check number', entry.checkNumber || '—'],
      ['Expense category', entry.expenseCategory || '—'], ['Budget category', entry.budgetCategory || '—'],
      ['Source', ledgerSourceLabel(entry.sourceType)], ['Note', entry.note || '—'],
      ['Imported file', entry.sourceFileName ? `${entry.sourceFileName}${entry.sourceRowNumber ? ` · row ${entry.sourceRowNumber}` : ''}` : '—']
    ];
    const list = element('dl', '');
    for (const [label, value] of fields) list.append(element('dt', '', label), element('dd', '', value));
    details.append(list); party.append(details);
    const category = gridCell(row, entry.expenseCategory || entry.budgetCategory || '—');
    if (entry.expenseCategory) category.append(element('small', '', entry.budgetCategory || ''));
    const payment = gridCell(row, entry.paymentType || '—');
    payment.append(element('small', '', ledgerSourceLabel(entry.sourceType)));
    if (entry.checkNumber) payment.append(element('small', '', `Check ${entry.checkNumber}`));
    const amount = gridCell(row, formatMoney(entry.amount), 'admin-ledger-amount');
    amount.append(element('small', `admin-ledger-type-${displayType}`, titleCase(displayType)));
    const receiptCell = document.createElement("td");
    receiptCell.className = "admin-ledger-receipt-cell";
    if (entry.entryType === "expense" && displayType !== "transfer") {
      const receiptTotal = Number(entry.receiptCount || 0);
      const receiptButton = element("button", "admin-button admin-button-outline admin-receipt-button");
      receiptButton.type = "button";
      receiptButton.setAttribute("aria-label", `${receiptTotal ? `View ${plural(receiptTotal, "receipt")}` : "Add a receipt"} for this expense`);
      receiptButton.append(
        element("span", "", String.fromCodePoint(0x1f4f7)),
        document.createTextNode(receiptTotal ? String(receiptTotal) : "Add"),
      );
      receiptButton.addEventListener("click", () => openLedgerReceiptDialog(entry));
      receiptCell.append(receiptButton);
    } else {
      receiptCell.textContent = "\u2014";
      receiptCell.classList.add("admin-grid-muted");
    }
    row.append(receiptCell);
    const actionsCell = document.createElement("td");
    const actions = element("div", "admin-ledger-row-actions");
    const edit = element("button", "admin-button admin-button-outline", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => openLedgerEntryDialog(entry));
    const remove = element("button", "admin-button admin-button-danger", "Delete");
    remove.type = "button";
    remove.addEventListener("click", async () => {
      const receiptWarning = Number(entry.receiptCount || 0) ? ` This also permanently removes ${plural(Number(entry.receiptCount), "stored receipt")}.` : "";
      const confirmation = window.prompt(`Permanently delete this ${titleCase(displayType)} entry for ${formatMoney(entry.amount)} on ${formatDate(entry.transactionDate, false)}?${receiptWarning}\n\nType DELETE to confirm.`);
      if (confirmation === null) return;
      if (confirmation !== "DELETE") {
        ledgerStatus.textContent = "Nothing was deleted. Enter DELETE exactly to confirm permanent deletion.";
        return;
      }
      setBusy(remove, true, "Deleting…");
      ledgerStatus.textContent = "Deleting the ledger entry…";
      try {
        await api(`/ledger/entries/${encodeURIComponent(entry.id)}`, { method: "DELETE" });
        ledgerStatus.textContent = "The ledger entry was permanently deleted.";
        await loadLedger();
      } catch (error) {
        ledgerStatus.textContent = error.message;
        setBusy(remove, false);
      }
    });
    actions.append(edit, remove);
    if(entry.entryType==='income'&&entry.charitableAmount>0) actions.append(window.HsGiftThanks.button(api,entry.id,null,entry.giftCount>0&&entry.thanksSent>=entry.giftCount));
    actionsCell.append(actions);
    row.append(actionsCell);
    body.append(row);
  });
  table.append(head, body);
  return prepareResponsiveTable(table);
}

function ledgerReceiptFilePath(ledgerEntryId, receiptId) {
  return `/ledger/entries/${encodeURIComponent(ledgerEntryId)}/receipts/${encodeURIComponent(receiptId)}/file`;
}

function formatFileSize(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(value >= 100 * 1024 ? 0 : 1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality));
}

function optimizedReceiptPhotoName(fileName) {
  const name = String(fileName || "receipt-photo").trim() || "receipt-photo";
  const stem = name.replace(/\.[^.]+$/, "") || "receipt-photo";
  return `${stem}-optimized.jpg`;
}

async function optimizeLedgerReceiptPhonePhoto(file) {
  const unchanged = { file, optimized: false, originalSize: file.size, optimizedSize: file.size };
  if (!file.type.startsWith("image/") || typeof window.createImageBitmap !== "function") return unchanged;

  let bitmap;
  try {
    try {
      bitmap = await window.createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      bitmap = await window.createImageBitmap(file);
    }

    const longestEdge = Math.max(bitmap.width, bitmap.height);
    if (!longestEdge) return unchanged;
    const scale = Math.min(1, LEDGER_RECEIPT_PHONE_PHOTO_MAX_EDGE / longestEdge);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return unchanged;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, "image/jpeg", LEDGER_RECEIPT_PHONE_PHOTO_JPEG_QUALITY);
    if (!blob || blob.type !== "image/jpeg" || blob.size >= file.size) return unchanged;
    const optimizedFile = new File([blob], optimizedReceiptPhotoName(file.name), {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
    return { file: optimizedFile, optimized: true, originalSize: file.size, optimizedSize: optimizedFile.size };
  } catch {
    return unchanged;
  } finally {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
  }
}

function createLedgerReceiptCard(receipt) {
  const card = element("article", "admin-receipt-card");
  const filePath = ledgerReceiptFilePath(state.ledgerReceiptEntryId, receipt.id);
  const previewLink = element("a", receipt.previewable ? "admin-receipt-preview" : "admin-receipt-file-icon");
  previewLink.href = `${API_BASE}${filePath}`;
  previewLink.target = "_blank";
  previewLink.rel = "noopener";
  previewLink.setAttribute("aria-label", `View ${receipt.originalFileName}`);
  if (receipt.previewable) {
    const image = document.createElement("img");
    image.src = `${API_BASE}${filePath}`;
    image.alt = `Receipt preview: ${receipt.originalFileName}`;
    image.loading = "lazy";
    previewLink.append(image);
  } else {
    previewLink.textContent = receipt.mediaType === "application/pdf" ? "PDF" : "IMAGE";
  }

  const copy = element("div", "admin-receipt-card-copy");
  copy.append(
    element("strong", "", receipt.originalFileName),
    element("span", "", `${formatFileSize(receipt.fileSize)} \u00b7 added ${formatDate(receipt.createdAt)}`),
  );

  const actions = element("div", "admin-receipt-card-actions");
  const view = element("a", "admin-button admin-button-outline", "View");
  view.href = `${API_BASE}${filePath}`;
  view.target = "_blank";
  view.rel = "noopener";
  const remove = element("button", "admin-button admin-button-danger", "Delete");
  remove.type = "button";
  remove.addEventListener("click", async () => {
    if (!window.confirm(`Permanently delete the receipt file "${receipt.originalFileName}"? This cannot be undone.`)) return;
    setBusy(remove, true, "Deleting\u2026");
    ledgerReceiptStatus.textContent = "Deleting the receipt file\u2026";
    try {
      await api(`/ledger/entries/${encodeURIComponent(state.ledgerReceiptEntryId)}/receipts/${encodeURIComponent(receipt.id)}`, { method: "DELETE" });
      await loadLedgerReceipts();
      await loadLedger();
      ledgerReceiptStatus.textContent = "The receipt file was permanently deleted.";
    } catch (error) {
      ledgerReceiptStatus.textContent = error.message;
      setBusy(remove, false);
    }
  });
  actions.append(view, remove);
  card.append(previewLink, copy, actions);
  return card;
}

function renderLedgerReceipts(receipts) {
  const files = receipts || [];
  state.ledgerReceiptFileCount = files.length;
  ledgerReceiptCount.textContent = plural(files.length, "file");
  if (!files.length) {
    ledgerReceiptList.replaceChildren(element("p", "admin-receipt-empty", "No receipts are stored for this expense yet."));
    return;
  }
  ledgerReceiptList.replaceChildren(...files.map(createLedgerReceiptCard));
}

async function loadLedgerReceipts() {
  if (!state.ledgerReceiptEntryId) return;
  ledgerReceiptList.setAttribute("aria-busy", "true");
  ledgerReceiptStatus.textContent = "Loading receipt files\u2026";
  try {
    const { result } = await api(`/ledger/entries/${encodeURIComponent(state.ledgerReceiptEntryId)}/receipts`);
    state.ledgerReceiptLimits = result.limits || state.ledgerReceiptLimits;
    renderLedgerReceipts(result.receipts || []);
    ledgerReceiptStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) ledgerReceiptStatus.textContent = error.message;
  } finally {
    ledgerReceiptList.removeAttribute("aria-busy");
  }
}

function openLedgerReceiptDialog(entry) {
  if (!entry || entry.entryType !== "expense") return;
  state.ledgerReceiptEntryId = entry.id;
  state.ledgerReceiptFileCount = Number(entry.receiptCount || 0);
  ledgerReceiptStatus.textContent = "";
  ledgerReceiptEntrySummary.textContent = `${formatDate(entry.transactionDate, false)} \u00b7 ${formatMoney(entry.amount)} \u00b7 ${entry.name || "Expense"}`;
  ledgerReceiptList.replaceChildren(element("p", "admin-receipt-empty", "Loading receipt files\u2026"));
  ledgerReceiptCount.textContent = plural(state.ledgerReceiptFileCount, "file");
  if (!ledgerReceiptDialog.open) ledgerReceiptDialog.showModal();
  loadLedgerReceipts();
}

async function uploadLedgerReceiptFiles(fileList, { optimizePhonePhotos = false } = {}) {
  if (state.ledgerReceiptUploading || !state.ledgerReceiptEntryId) return;
  const selectedFiles = Array.from(fileList || []).filter(file => file instanceof File);
  if (!selectedFiles.length) return;
  const remaining = Math.max(0, Number(state.ledgerReceiptLimits.maxFiles || 20) - state.ledgerReceiptFileCount);
  if (selectedFiles.length > remaining) {
    ledgerReceiptStatus.textContent = remaining
      ? `Choose no more than ${plural(remaining, "additional file")} for this expense.`
      : "This expense already has the maximum number of receipt files.";
    return;
  }

  state.ledgerReceiptUploading = true;
  takeLedgerReceiptPhotoButton.disabled = true;
  chooseLedgerReceiptFilesButton.disabled = true;
  takeLedgerReceiptPhotoButton.setAttribute("aria-busy", "true");
  chooseLedgerReceiptFilesButton.setAttribute("aria-busy", "true");
  try {
    let preparedFiles = selectedFiles.map(file => ({ file, optimized: false, originalSize: file.size, optimizedSize: file.size }));
    if (optimizePhonePhotos) {
      ledgerReceiptStatus.textContent = "Optimizing phone photo before secure upload\u2026";
      preparedFiles = [];
      for (const file of selectedFiles) preparedFiles.push(await optimizeLedgerReceiptPhonePhoto(file));
    }
    const files = preparedFiles.map(result => result.file);
    const maximumBytes = Number(state.ledgerReceiptLimits.maxFileBytes || 10 * 1024 * 1024);
    const oversized = files.find(file => file.size > maximumBytes);
    if (oversized) throw new Error(`"${oversized.name}" is larger than 10 MB. Choose a smaller file.`);

    let uploaded = 0;
    for (const file of files) {
      ledgerReceiptStatus.textContent = `Uploading ${uploaded + 1} of ${files.length}: ${file.name}`;
      const formData = new FormData();
      formData.append("file", file, file.name);
      await api(`/ledger/entries/${encodeURIComponent(state.ledgerReceiptEntryId)}/receipts`, { method: "POST", body: formData });
      uploaded += 1;
    }
    await loadLedgerReceipts();
    await loadLedger();
    const optimizedPhotos = preparedFiles.filter(result => result.optimized);
    const optimizationSummary = optimizedPhotos.length === 1
      ? ` Phone photo reduced from ${formatFileSize(optimizedPhotos[0].originalSize)} to ${formatFileSize(optimizedPhotos[0].optimizedSize)}.`
      : optimizedPhotos.length > 1
        ? ` ${plural(optimizedPhotos.length, "phone photo")} optimized before upload.`
        : "";
    ledgerReceiptStatus.textContent = `${plural(uploaded, "receipt file")} uploaded securely.${optimizationSummary}`;
  } catch (error) {
    ledgerReceiptStatus.textContent = error.message;
  } finally {
    state.ledgerReceiptUploading = false;
    ledgerReceiptCameraInput.value = "";
    ledgerReceiptFileInput.value = "";
    takeLedgerReceiptPhotoButton.disabled = false;
    chooseLedgerReceiptFilesButton.disabled = false;
    takeLedgerReceiptPhotoButton.removeAttribute("aria-busy");
    chooseLedgerReceiptFilesButton.removeAttribute("aria-busy");
  }
}

function ensureLedgerYears() {
  const select = document.querySelector("#ledger-year-filter");
  if (select.options.length > 1) return;
  const current = new Date().getFullYear();
  for (let year = current; year >= 2020; year -= 1) {
    const option = element("option", "", String(year));
    option.value = String(year);
    select.append(option);
  }
}

async function loadLedger() {
  const kind = ledgerFilters.elements.entryType.value;
  document.querySelector('#ledger-view-title').textContent = kind === 'income' ? 'Income received' : kind === 'expense' ? 'Ministry expenses' : kind === 'transfer' ? 'Internal transfers' : 'Hope Sojourns financial ledger';
  document.querySelectorAll('[data-ledger-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.ledgerView === kind)));
  updateSidebarSelection(state.view);
  ensureLedgerYears();
  ledgerStatus.textContent = "Loading ledger…";
  ledgerTableShell.setAttribute("aria-busy", "true");
  try {
    const { result } = await api(`/ledger?${ledgerFilterQuery()}`);
    ledgerTableShell.replaceChildren(renderLedgerTable(result.entries || []));
    await window.HsGiftThanks.settings(api);
    ledgerIncome.textContent = formatMoney(result.summary?.income);
    ledgerExpense.textContent = formatMoney(result.summary?.expense);
    ledgerTransfer.textContent = formatMoney(result.summary?.transfer);
    ledgerBalance.textContent = formatMoney(result.summary?.balance);
    ledgerCount.textContent = String(result.summary?.count || 0);
    ledgerBalance.closest("article").classList.toggle("is-negative", Number(result.summary?.balance || 0) < 0);
    state.ledgerPage = result.page || 1;
    state.ledgerPages = result.pages || 1;
    ledgerPageLabel.textContent = `Page ${state.ledgerPage} of ${state.ledgerPages}`;
    previousLedgerPage.disabled = state.ledgerPage <= 1;
    nextLedgerPage.disabled = state.ledgerPage >= state.ledgerPages;
    applyLedgerCategories(result.categories || {});
    resultsCount.textContent = plural(result.total || 0, "ledger entry", "ledger entries");
    ledgerStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) ledgerStatus.textContent = error.message;
  } finally {
    ledgerTableShell.removeAttribute("aria-busy");
  }
}

async function loadLedgerDonors() {
  const selected = ledgerPersonSelect.value;
  try {
    const { result } = await api("/people?page=1&pageSize=50&contactType=donor&sort=name_asc");
    const options = [element("option", "", "No contact link")];
    options[0].value = "";
    for (const person of result.people || []) {
      const option = element("option", "", `${person.firstName} ${person.lastName}${person.email ? ` · ${person.email}` : ""}`);
      option.value = person.id;
      options.push(option);
    }
    ledgerPersonSelect.replaceChildren(...options);
    if ([...ledgerPersonSelect.options].some(option => option.value === selected)) ledgerPersonSelect.value = selected;
  } catch (error) {
    ledgerEntryStatus.textContent = error.message;
  }
}

function openLedgerEntryDialogLegacy() {
  ledgerEntryForm.reset();
  ledgerEntryForm.elements.transactionDate.value = new Date().toISOString().slice(0, 10);
  ledgerEntryForm.elements.entryType.value = "income";
  ledgerEntryForm.elements.paymentType.value = "Check";
  ledgerEntryForm.elements.budgetCategory.value = "General";
  ledgerEntryStatus.textContent = "";
  loadLedgerDonors();
  if (!ledgerEntryDialog.open) ledgerEntryDialog.showModal();
  ledgerEntryForm.elements.transactionDate.focus();
}

function ledgerImportFormDataLegacy(file) {
  const formData = new FormData();
  formData.set("file", file, file.name);
  return formData;
}
function openLedgerEntryDialog(entry = null) {
  ledgerEntryForm.reset();
  state.ledgerEditingEntryId = entry?.id || "";
  ledgerEntryTitle.textContent = entry ? "Edit ledger entry" : "Add income or expense";
  saveLedgerEntryButton.textContent = entry ? "Save changes" : "Save ledger entry";
  ledgerEntryForm.elements.transactionDate.value = entry?.transactionDate || localDateInputValue();
  ledgerEntryForm.elements.entryType.value = entry?.entryType || "income";
  ledgerEntryForm.elements.transactionPurpose.value = entry?.transactionPurpose || (entry?.entryType === "expense" ? "general" : "donation");
  ledgerEntryForm.elements.paymentType.value = entry?.paymentType || "Check";
  ledgerEntryForm.elements.expenseCategory.value = entry?.expenseCategory || "";
  ledgerEntryForm.elements.amount.value = entry?.amount || "";
  ledgerEntryForm.elements.charitableAmount.value = entry ? Number(entry.charitableAmount || 0) : "";
  ledgerEntryForm.elements.budgetCategory.value = entry?.budgetCategory || "General";
  ledgerEntryForm.elements.checkNumber.value = entry?.checkNumber || "";
  ledgerEntryForm.elements.name.value = entry?.name || "";
  ledgerEntryForm.elements.personId.value = entry?.personId || "";
  ledgerEntryForm.elements.note.value = entry?.note || "";
  ledgerEntryStatus.classList.remove("is-success");
  ledgerEntryStatus.textContent = entry?.sourceType === "csm"
    ? "This entry came from the Hope Sojourns Inbox. Your changes apply to the ledger row."
    : entry?.sourceType === "import" ? "This entry came from a spreadsheet. Your changes apply to the ledger row." : "";
  loadLedgerDonors();
  if (!ledgerEntryDialog.open) ledgerEntryDialog.showModal();
  ledgerEntryForm.elements.transactionDate.focus();
}


function resetLedgerImportLegacy(focusFile = false) {
  ledgerImportForm.reset();
  state.ledgerImportFile = null;
  ledgerImportPreview.hidden = true;
  ledgerImportStatus.textContent = "";
  ledgerImportStatus.classList.remove("is-success");
  ledgerImportTableShell.replaceChildren();
  commitLedgerImportButton.disabled = true;
  commitLedgerImportButton.textContent = "Import new rows";
  if (focusFile) ledgerImportFile.focus();
}

function renderLedgerImportRowsLegacy(rows, committed) {
  const table = element("table", "admin-import-table");
  table.append(element("caption", "", committed ? "Ledger spreadsheet import results" : "Ledger spreadsheet import preview"));
  const head = document.createElement("thead");
  const heading = document.createElement("tr");
  ["Row", "Status", "Date", "Type", "Amount", "Name", "Review details"].forEach(label => heading.append(element("th", "", label)));
  head.append(heading);
  const body = document.createElement("tbody");
  for (const item of rows || []) {
    const row = document.createElement("tr");
    if (["error", "conflict"].includes(item.action)) row.classList.add("admin-import-row-error");
    row.append(element("td", "", String(item.rowNumber)));
    const action = committed && item.action === "new" ? "Imported" : item.action === "new" ? "New" : item.action === "already_loaded" ? "Already loaded" : item.action === "conflict" ? "Changed Seq #" : "Needs correction";
    row.append(element("td", "", action));
    row.append(element("td", "", item.transactionDate ? formatDate(item.transactionDate, false) : "—"));
    row.append(element("td", "", item.entryType ? titleCase(item.entryType) : "—"));
    row.append(element("td", "", item.amount ? formatMoney(item.amount) : "—"));
    row.append(element("td", "", item.name || "—"));
    const details = document.createElement("td");
    const messages = element("ul", "admin-import-messages");
    for (const error of item.errors || []) messages.append(element("li", "admin-import-message-error", error));
    if (!messages.children.length) {
      const message = item.action === "already_loaded" ? "This exact entry is already in the ledger and will be ignored." : "Ready to import.";
      messages.append(element("li", "", message));
    }
    details.append(messages);
    row.append(details);
    body.append(row);
  }
  table.append(head, body);
  return prepareResponsiveTable(table);
}

function renderLedgerImportResultLegacy(result, committed = false) {
  ledgerImportFileName.textContent = result.fileName;
  ledgerImportNew.textContent = String(result.newRows || 0);
  ledgerImportLoaded.textContent = String(result.alreadyLoaded || 0);
  ledgerImportConflicts.textContent = String(result.conflicts || 0);
  ledgerImportErrors.textContent = String(result.errors || 0);
  ledgerImportHelp.textContent = committed
    ? `${plural(result.imported || 0, "new entry", "new entries")} imported. Previously loaded, changed, and invalid rows were not added twice.`
    : "Only rows marked New will be saved. Already loaded rows are safely ignored.";
  ledgerImportTableShell.replaceChildren(renderLedgerImportRows(result.rows || [], committed));
  ledgerImportPreview.hidden = false;
  commitLedgerImportButton.disabled = committed || !result.canImport;
  commitLedgerImportButton.textContent = committed ? "Import complete" : "Import new rows";
  ledgerImportPreview.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function ledgerReviewPayload() {
  const fields = ["rowNumber", "sequence", "transactionDate", "entryType", "paymentType", "expenseCategory", "amount", "name", "budgetCategory", "checkNumber", "note"];
  return state.ledgerImportRows.map(row => Object.fromEntries(fields.map(field => [field, row[field] ?? ""])));
}

function ledgerImportFormData(file, includeReview = false) {
  const formData = new FormData();
  formData.set("file", file, file.name);
  if (includeReview) formData.set("reviewRows", JSON.stringify(ledgerReviewPayload()));
  return formData;
}

function updateLedgerImportSelectionState() {
  const available = new Set(state.ledgerImportRows.map(row => Number(row.rowNumber)));
  for (const rowNumber of state.selectedLedgerImportRows) if (!available.has(rowNumber)) state.selectedLedgerImportRows.delete(rowNumber);
  const count = state.selectedLedgerImportRows.size;
  ledgerImportSelectionCount.textContent = plural(count, "entry", "entries") + " selected";
  removeSelectedLedgerImportButton.disabled = count === 0;
}

function resetLedgerImport(focusFile = false) {
  ledgerImportForm.reset();
  state.ledgerImportFile = null;
  state.ledgerImportRows = [];
  state.ledgerImportResult = null;
  state.selectedLedgerImportRows.clear();
  ledgerImportPreview.hidden = true;
  ledgerImportStatus.textContent = "";
  ledgerImportStatus.classList.remove("is-success");
  ledgerImportTableShell.replaceChildren();
  commitLedgerImportButton.disabled = true;
  commitLedgerImportButton.textContent = "Validate and import reviewed rows";
  ledgerImportSelectionCount.parentElement.hidden = false;
  updateLedgerImportSelectionState();
  if (focusFile) ledgerImportFile.focus();
}

function ledgerImportActionLabel(item) {
  return item.action === "new" ? "New" : item.action === "already_loaded" ? "Already loaded" : item.action === "conflict" ? "Changed Seq #" : "Needs correction";
}

function ledgerImportEditCell(item, key, options = {}) {
  const cell = document.createElement("td");
  const input = document.createElement(options.select ? "select" : "input");
  if (options.select) {
    for (const value of options.options || []) {
      const option = element("option", "", value.label);
      option.value = value.value;
      input.append(option);
    }
  } else {
    input.type = options.type || "text";
    if (options.maxLength) input.maxLength = options.maxLength;
    if (options.step) input.step = options.step;
    if (options.min) input.min = options.min;
    if (options.max) input.max = options.max;
    if (options.list) input.setAttribute("list", options.list);
  }
  input.value = String(item[key] ?? "");
  input.setAttribute("aria-label", `${options.label || key} for spreadsheet row ${item.rowNumber}`);
  if (options.className) input.className = options.className;
  const update = () => { item[key] = input.value; };
  input.addEventListener("input", update);
  input.addEventListener("change", update);
  cell.append(input);
  return cell;
}

function renderLedgerImportRows(rows, committed) {
  if (committed) return renderLedgerImportRowsLegacy(rows, true);
  const table = element("table", "admin-import-table admin-ledger-import-edit-table");
  table.append(element("caption", "", "Editable ledger spreadsheet import preview"));
  const head = document.createElement("thead");
  const heading = document.createElement("tr");
  const selectionHeading = document.createElement("th");
  const selectAll = document.createElement("input");
  selectAll.type = "checkbox";
  selectAll.setAttribute("aria-label", "Select every spreadsheet entry shown");
  selectAll.checked = rows.length > 0 && rows.every(item => state.selectedLedgerImportRows.has(Number(item.rowNumber)));
  selectAll.addEventListener("change", () => {
    for (const item of rows) {
      if (selectAll.checked) state.selectedLedgerImportRows.add(Number(item.rowNumber));
      else state.selectedLedgerImportRows.delete(Number(item.rowNumber));
    }
    table.querySelectorAll("[data-ledger-import-select]").forEach(box => { box.checked = selectAll.checked; });
    updateLedgerImportSelectionState();
  });
  selectionHeading.append(selectAll);
  heading.append(selectionHeading);
  ["Row", "Status", "Seq #", "Date", "Type", "Payment", "Expense category", "Amount", "Name", "Budget category", "Check #", "Note", "Review details"].forEach(label => heading.append(element("th", "", label)));
  head.append(heading);
  const body = document.createElement("tbody");
  for (const item of rows) {
    const row = document.createElement("tr");
    if (["error", "conflict"].includes(item.action)) row.classList.add("admin-import-row-error");
    const selection = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.ledgerImportSelect = "";
    checkbox.checked = state.selectedLedgerImportRows.has(Number(item.rowNumber));
    checkbox.setAttribute("aria-label", `Select spreadsheet row ${item.rowNumber}`);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) state.selectedLedgerImportRows.add(Number(item.rowNumber));
      else state.selectedLedgerImportRows.delete(Number(item.rowNumber));
      updateLedgerImportSelectionState();
    });
    selection.append(checkbox);
    row.append(selection, element("td", "", String(item.rowNumber)), element("td", "", ledgerImportActionLabel(item)));
    row.append(
      ledgerImportEditCell(item, "sequence", { label: "Sequence number", maxLength: 30 }),
      ledgerImportEditCell(item, "transactionDate", { label: "Transaction date", type: "date" }),
      ledgerImportEditCell(item, "entryType", { label: "Income or expense", select: true, options: [{ value: "income", label: "Income" }, { value: "expense", label: "Expense" }] }),
      ledgerImportEditCell(item, "paymentType", { label: "Payment type", maxLength: 80, list: "ledger-payment-types" }),
      ledgerImportEditCell(item, "expenseCategory", { label: "Expense category", maxLength: 100, list: "ledger-expense-categories" }),
      ledgerImportEditCell(item, "amount", { label: "Amount", type: "number", min: "0.01", max: "100000000", step: "0.01" }),
      ledgerImportEditCell(item, "name", { label: "Name", maxLength: 160 }),
      ledgerImportEditCell(item, "budgetCategory", { label: "Budget category", maxLength: 100, list: "ledger-budget-categories" }),
      ledgerImportEditCell(item, "checkNumber", { label: "Check number", maxLength: 40 }),
      ledgerImportEditCell(item, "note", { label: "Note", maxLength: 1000, className: "admin-ledger-import-note-field" }),
    );
    const details = document.createElement("td");
    const messages = element("ul", "admin-import-messages");
    for (const error of item.errors || []) messages.append(element("li", "admin-import-message-error", error));
    if (!messages.children.length) messages.append(element("li", "", item.action === "already_loaded" ? "This exact entry is already in the ledger." : "Ready for validation."));
    details.append(messages);
    row.append(details);
    body.append(row);
  }
  table.append(head, body);
  updateLedgerImportSelectionState();
  return prepareResponsiveTable(table);
}

function renderLedgerImportResult(result, committed = false) {
  if (!committed) {
    state.ledgerImportRows = (result.rows || []).map(row => ({ ...row }));
    state.ledgerImportResult = { ...result, rows: state.ledgerImportRows };
    state.selectedLedgerImportRows.clear();
  }
  const rows = committed ? (result.rows || []) : state.ledgerImportRows;
  const count = action => rows.filter(row => row.action === action).length;
  ledgerImportFileName.textContent = result.fileName;
  ledgerImportNew.textContent = String(count("new"));
  ledgerImportLoaded.textContent = String(count("already_loaded"));
  ledgerImportConflicts.textContent = String(count("conflict"));
  ledgerImportErrors.textContent = String(count("error"));
  ledgerImportHelp.textContent = committed
    ? `${plural(result.imported || 0, "new entry", "new entries")} imported. Previously loaded, changed, and invalid rows were not added twice.`
    : "Edit fields as needed. Select and remove any entry you do not want included. The remaining rows will be validated again, and only new valid entries will be saved.";
  ledgerImportTableShell.replaceChildren(renderLedgerImportRows(rows, committed));
  ledgerImportPreview.hidden = false;
  ledgerImportSelectionCount.parentElement.hidden = committed;
  commitLedgerImportButton.disabled = committed || rows.length === 0;
  commitLedgerImportButton.textContent = committed ? "Import complete" : "Validate and import reviewed rows";
  ledgerImportPreview.scrollIntoView({ behavior: "smooth", block: "nearest" });
}


function selectedLedgerImportFile() {
  const file = ledgerImportFile.files?.[0];
  if (!file) throw new Error("Choose the income and expense spreadsheet.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Choose a spreadsheet smaller than 2 MB.");
  if (!/\.(xlsx|csv)$/i.test(file.name)) throw new Error("Choose an Excel .xlsx file or CSV.");
  return file;
}
async function loadRecordsLegacy() {
  previousPage.disabled = true;
  nextPage.disabled = true;
  if (state.view === "people") await loadPeople();
  else if (state.view === "requests") await loadSubmissions();
  else if (state.view === "grid") await loadPeopleGrid();
  else if (state.view === "csm-inbox") await loadCsmInbox();
  else if (state.view === "teams") await loadTeams();
  else if (state.view === "ministries") await loadMinistries();
  else {
    resultsCount.textContent = "13 working documents";
    submissionsStatus.textContent = "";
  }
  if (state.view !== "csm-inbox") await refreshCsmBadge();
}

function switchViewLegacy(view, focusTab = false) {
  state.view = view;
  state.page = 1;
  const showPeople = view === "people";
  const showRequests = view === "requests";
  const showGrid = view === "grid";
  const showCsmInbox = view === "csm-inbox";
  const showTeams = view === "teams";
  const showMinistries = view === "ministries";
  const showInternshipToolkit = view === "internship-toolkit";
  peopleViewTab.classList.toggle("is-active", showPeople);
  peopleViewTab.setAttribute("aria-selected", String(showPeople));
  peopleViewTab.tabIndex = showPeople ? 0 : -1;
  requestsViewTab.classList.toggle("is-active", showRequests);
  requestsViewTab.setAttribute("aria-selected", String(showRequests));
  requestsViewTab.tabIndex = showRequests ? 0 : -1;
  gridViewTab.classList.toggle("is-active", showGrid);
  gridViewTab.setAttribute("aria-selected", String(showGrid));
  gridViewTab.tabIndex = showGrid ? 0 : -1;
  csmInboxViewTab.classList.toggle("is-active", showCsmInbox);
  csmInboxViewTab.setAttribute("aria-selected", String(showCsmInbox));
  csmInboxViewTab.tabIndex = showCsmInbox ? 0 : -1;
  teamsViewTab.classList.toggle("is-active", showTeams);
  teamsViewTab.setAttribute("aria-selected", String(showTeams));
  teamsViewTab.tabIndex = showTeams ? 0 : -1;
  ministriesViewTab.classList.toggle("is-active", showMinistries);
  ministriesViewTab.setAttribute("aria-selected", String(showMinistries));
  ministriesViewTab.tabIndex = showMinistries ? 0 : -1;
  internshipToolkitViewTab.classList.toggle("is-active", showInternshipToolkit);
  internshipToolkitViewTab.setAttribute("aria-selected", String(showInternshipToolkit));
  internshipToolkitViewTab.tabIndex = showInternshipToolkit ? 0 : -1;
  peopleList.hidden = !showPeople;
  contactToolbar.hidden = !showPeople;
  submissionsList.hidden = !showRequests;
  peopleGrid.hidden = !showGrid;
  csmInboxWorkspace.hidden = !showCsmInbox;
  teamsWorkspace.hidden = !showTeams;
  ministriesWorkspace.hidden = !showMinistries;
  internshipToolkitWorkspace.hidden = !showInternshipToolkit;
  filterForm.hidden = showCsmInbox || showTeams || showMinistries || showInternshipToolkit;
  recordsPagination.hidden = showPeople || showCsmInbox || showTeams || showMinistries || showInternshipToolkit;
  exportButton.hidden = showCsmInbox || showTeams || showMinistries || showInternshipToolkit;
  submissionsEmpty.hidden = true;
  recordsTitle.textContent = showPeople ? "Master contacts" : showRequests ? "Individual requests" : showGrid ? "Contact spreadsheet" : showCsmInbox ? "Payment inbox" : showTeams ? "Teams" : showMinistries ? "Ministries" : "Internship toolkit";
  if (focusTab) (showPeople ? peopleViewTab : showRequests ? requestsViewTab : showGrid ? gridViewTab : showCsmInbox ? csmInboxViewTab : showTeams ? teamsViewTab : showMinistries ? ministriesViewTab : internshipToolkitViewTab).focus();
  loadRecords();
}

async function loadRecords() {
  previousPage.disabled = true;
  nextPage.disabled = true;
  if (state.view === "people") await loadPeople();
  else if (state.view === "requests") await loadSubmissions();
  else if (state.view === "grid") await loadPeopleGrid();
  else if (state.view === "csm-inbox") await loadCsmInbox();
  else if (state.view === "ledger") await loadLedger();
  else if (state.view === "teams") await loadTeams();
  else if (state.view === "ministries") await loadMinistries();
  else {
    resultsCount.textContent = "13 working documents";
    submissionsStatus.textContent = "";
  }
  if (state.view !== "csm-inbox") await refreshCsmBadge();
  state.lastDataRefreshAt = Date.now();
}

function switchView(view, focusTab = false) {
  state.view = view;
  state.page = 1;
  if (view === "ledger") state.ledgerPage = 1;
  const visibility = {
    people: view === "people",
    requests: view === "requests",
    grid: view === "grid",
    "csm-inbox": view === "csm-inbox",
    ledger: view === "ledger",
    teams: view === "teams",
    ministries: view === "ministries",
    "internship-toolkit": view === "internship-toolkit",
  };
  const tabs = {
    people: peopleViewTab,
    requests: requestsViewTab,
    grid: gridViewTab,
    "csm-inbox": csmInboxViewTab,
    ledger: ledgerViewTab,
    teams: teamsViewTab,
    ministries: ministriesViewTab,
    "internship-toolkit": internshipToolkitViewTab,
  };
  Object.entries(tabs).forEach(([name, tab]) => {
    const active = visibility[name];
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  peopleList.hidden = !visibility.people;
  contactToolbar.hidden = !visibility.people;
  submissionsList.hidden = !visibility.requests;
  peopleGrid.hidden = !visibility.grid;
  csmInboxWorkspace.hidden = !visibility["csm-inbox"];
  ledgerWorkspace.hidden = !visibility.ledger;
  teamsWorkspace.hidden = !visibility.teams;
  ministriesWorkspace.hidden = !visibility.ministries;
  internshipToolkitWorkspace.hidden = !visibility["internship-toolkit"];
  const standalone = visibility["csm-inbox"] || visibility.ledger || visibility.teams || visibility.ministries || visibility["internship-toolkit"];
  filterForm.hidden = standalone;
  recordsPagination.hidden = visibility.people || standalone;
  exportButton.hidden = standalone;
  submissionsEmpty.hidden = true;
  const titles = {
    people: "Master contacts",
    requests: "Individual requests",
    grid: "Contact spreadsheet",
    "csm-inbox": "Payment inbox",
    ledger: "Income and expense ledger",
    teams: "Teams",
    ministries: "Ministries",
    "internship-toolkit": "Internship toolkit",
  };
  recordsTitle.textContent = titles[view];
  mobileWorkspaceSelect.value = view;
  if (location.hash !== "#settings" && !(view === "ledger" && ["#income", "#expenses"].includes(location.hash))) window.history.replaceState(null, "", "#" + view);
  updateSidebarSelection(view);
  window.HSMmtNav?.selection();
  if (focusTab) tabs[view].focus();
  loadRecords();
}
function detailList(items) {
  const list = element("ul", "admin-detail-list");
  items.forEach(([label, value]) => {
    const item = element("li");
    item.append(element("span", "", label), element("strong", "", value || "Not provided"));
    list.append(item);
  });
  return list;
}

function detailReload(recordType, recordId) {
  return recordType === "person" ? loadPersonDetail(recordId) : loadSubmissionDetail(recordId);
}

function createInterestRow(record, interest, recordType) {
  const row = element("div", "admin-interest-row");
  const copy = element("div", "admin-interest-copy");
  copy.append(element("strong", "", interest.title));
  const details = [titleCase(interest.kind), interest.location, interest.partner, interest.duration].filter(Boolean).join(" · ");
  copy.append(element("span", "", details));

  const controls = element("div", "admin-interest-status");
  const select = document.createElement("select");
  select.setAttribute("aria-label", `Follow-up status for ${interest.title}`);
  ["new", "contacted", "exploring", "closed"].forEach(status => {
    const option = element("option", "", titleCase(status));
    option.value = status;
    option.selected = status === interest.status;
    select.append(option);
  });
  const save = element("button", "admin-button admin-button-quiet", "Save");
  save.type = "button";
  save.addEventListener("click", async () => {
    const submissionId = recordType === "person" ? record.latestSubmissionId : record.id;
    if (!submissionId) {
      detailStatus.textContent = "A request is required before this status can be updated.";
      return;
    }
    setBusy(save, true, "Saving…");
    detailStatus.textContent = "";
    try {
      await api(`/submissions/${submissionId}/status`, {
        method: "POST",
        body: { interestId: interest.id, status: select.value },
      });
      detailStatus.textContent = `${interest.title} is now ${titleCase(select.value).toLowerCase()}.`;
      await Promise.all([detailReload(recordType, record.id), loadRecords()]);
    } catch (error) {
      detailStatus.textContent = error.message;
    } finally {
      setBusy(save, false);
    }
  });
  controls.append(select, save);
  row.append(copy, controls);
  return row;
}

function createReplyItem(reply, record, recordType) {
  const item = element("article", "admin-reply-item");
  const header = element("header");
  header.append(element("h4", "", reply.subject), statusPill(reply.deliveryStatus));
  const body = element("p", "", reply.body);
  const footer = element("footer");
  footer.append(element("span", "", `To ${reply.recipientEmail || record.email}`));
  footer.append(element("span", "", reply.deliveryStatus === "sent"
    ? `Marked sent ${formatDate(reply.sentAt)}`
    : `Saved ${formatDate(reply.createdAt)}`));
  if (recordType === "person" && reply.submissionId) footer.append(element("span", "", `For request received ${formatDate(reply.submissionCreatedAt, false)}`));
  if (reply.deliveryStatus !== "sent" && reply.deliveryMethod === "email_client") {
    const markSent = element("button", "admin-button admin-button-outline", "Mark sent");
    markSent.type = "button";
    markSent.addEventListener("click", async () => {
      setBusy(markSent, true, "Saving…");
      try {
        await api(`/replies/${reply.id}/sent`, { method: "POST", body: {} });
        detailStatus.textContent = "Reply marked as sent.";
        await Promise.all([detailReload(recordType, record.id), loadRecords()]);
      } catch (error) {
        detailStatus.textContent = error.message;
      } finally {
        setBusy(markSent, false);
      }
    });
    footer.append(markSent);
  }
  if(reply.deliveryMethod==='email_service'&&reply.deliveryStatus!=='sent'){
    const review=element('button','admin-button admin-button-outline','Review delivery / retry');review.type='button';review.onclick=()=>openSubmission(reply.submissionId||record.id);footer.append(review);
  }
  item.append(header, body, footer);
  if (reply.errorMessage) item.append(element("p", "admin-reply-error", `Delivery note: ${reply.errorMessage}`));
  return item;
}

function replyDraft(record) {
  const selected = record.interests
    .filter(interest => interest.selectedInSubmission !== false)
    .map(interest => interest.title);
  const opportunityText = selected.length ? selected.join(", ") : "Hope Sojourns";
  return {
    subject: `Hope Sojourns follow-up for ${record.firstName}`,
    message: `Hi ${record.firstName},\n\nThank you for sharing your interest in ${opportunityText}. I would be glad to learn more about what you are hoping for and answer your questions.\n\nWhat days or times would work well for a short conversation?\n\nGo with Hope. Serve with Faith.\nHope Sojourns`,
  };
}

function createReplyComposer(record, submissionId, recordType) {
  const reply = element("section", "admin-detail-card");
  reply.append(element("h3", "", "Prepare a reply"));
  if (!submissionId) {
    reply.append(element("p", "admin-reply-help", "A request is required before a reply can be prepared."));
    return reply;
  }
  const form = element("form", "admin-reply-form");
  const draft = replyDraft(record);
  const sendId = crypto.randomUUID();
  reply.dataset.inquiryReply = submissionId;
  reply.append(element("p", "", `To: ${record.email}`));
  const subjectLabel = element("label");
  subjectLabel.append(element("span", "", "Subject"));
  const subject = document.createElement("input");
  subject.name = "subject";
  subject.maxLength = 160;
  subject.required = true;
  subject.value = draft.subject;
  subjectLabel.append(subject);
  const messageLabel = element("label");
  messageLabel.append(element("span", "", "Message"));
  const replyMessage = document.createElement("textarea");
  replyMessage.name = "message";
  replyMessage.maxLength = 3000;
  replyMessage.required = true;
  replyMessage.value = draft.message;
  messageLabel.append(replyMessage);
  const send = element("button", "admin-button admin-button-primary", "Send email from portal");
  send.type = "submit";
  form.append(subjectLabel, messageLabel, element("p", "admin-reply-help", "Review the recipient and message, then send directly from Hope Sojourns. Delivery status is saved here. Test mode captures the message without sending."), send);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    setBusy(send, true, "Preparing…");
    detailStatus.textContent = "";
    try {
      const { result } = await api(`/submissions/${submissionId}/replies`, {
        method: "POST",
        body: { subject: subject.value, message: replyMessage.value, sendId },
      });
      detailStatus.textContent = result.message;

      await Promise.all([detailReload(recordType, record.id), loadRecords()]);
    } catch (error) {
      detailStatus.textContent = error.message;
    } finally {
      setBusy(send, false);
    }
  });
  reply.append(form);
  return reply;
}

function createReplyHistory(record, recordType) {
  const history = element("section", "admin-detail-card");
  history.append(element("h3", "", "Reply history"));
  const historyList = element("div", "admin-reply-history");
  if (record.replies.length) record.replies.forEach(item => historyList.append(createReplyItem(item, record, recordType)));
  else historyList.append(element("p", "admin-reply-help", "No replies have been prepared yet."));
  history.append(historyList);
  return history;
}

function createContactHero(record, activityLabel, activityValue) {
  const hero = element("section", "admin-detail-hero");
  const heroCopy = element("div");
  heroCopy.append(element("h3", "", `${record.firstName} ${record.lastName}`));
  if (record.email) {
    const email = element("a", "", record.email);
    email.href = `mailto:${record.email}`;
    heroCopy.append(email);
  } else heroCopy.append(element("p", "", "No email address recorded"));
  if (record.phone) {
    const phone = element("p");
    const phoneLink = element("a", "", record.phone);
    phoneLink.href = `tel:${record.phone.replace(/[^0-9+]/g, "")}`;
    phone.append(phoneLink);
    heroCopy.append(phone);
  }
  const activity = element("div");
  activity.append(element("p", "", activityLabel), element("strong", "", activityValue));
  hero.append(heroCopy, activity);
  return hero;
}

async function refreshAfterDeletion(successMessage) {
  submissionDialog.close();
  state.currentRecordId = "";
  if (state.view === "teams" || state.view === "ministries") {
    if (state.view === "teams") await loadTeams();
  else if (state.view === "ministries") await loadMinistries();
  if (state.view !== "csm-inbox") await refreshCsmBadge();
  else {
    resultsCount.textContent = "13 working documents";
    submissionsStatus.textContent = "";
  }
    try {
      const { result } = await api("/people?page=1&pageSize=1");
      renderSummary(result.summary);
      populateOpportunityFilter(result.filterOptions);
    } catch (error) {
      if (error.status !== 401) submissionsStatus.textContent = error.message;
    }
  } else {
    await loadRecords();
  }
  submissionsStatus.textContent = successMessage;
}

function createDeletionPanel({ title, description, buttonLabel, promptMessage, path, successMessage }) {
  const section = element("section", "admin-detail-card admin-detail-card-wide admin-danger-zone");
  const copy = element("div");
  copy.append(element("h3", "", title), element("p", "", description));
  const button = element("button", "admin-button admin-button-danger", buttonLabel);
  button.type = "button";
  button.addEventListener("click", async () => {
    const confirmation = window.prompt(`${promptMessage}\n\nType DELETE to confirm.`);
    if (confirmation === null) return;
    if (confirmation !== "DELETE") {
      detailStatus.textContent = "Nothing was deleted. Enter DELETE exactly to confirm permanent deletion.";
      return;
    }
    setBusy(button, true, "Deleting…");
    detailStatus.textContent = "Deleting this record permanently…";
    try {
      await api(path, { method: "DELETE" });
      await refreshAfterDeletion(successMessage);
    } catch (error) {
      detailStatus.textContent = error.message;
      setBusy(button, false);
    }
  });
  section.append(copy, button);
  return section;
}

function renderSubmissionDetail(submission) {
  const fragment = document.createDocumentFragment();
  fragment.append(createContactHero(submission, "Received", formatDate(submission.createdAt)));

  const grid = element("div", "admin-detail-grid");
  const profile = element("section", "admin-detail-card");
  profile.append(element("h3", "", "Contact profile"));
  profile.append(detailList([
    ["Preferred contact", titleCase(submission.contactPreference)],
    ["Background or experience", submission.fieldOfStudy],
    ["Preferred timing", submission.preferredTiming],
    ["How did you hear about us?", submission.referralSourceLabel],
    ["Referral details", submission.referralDetail],
    ["Consent recorded", formatDate(submission.consentAt)],
    ["Source page", submission.sourcePage],
  ]));

  const message = element("section", "admin-detail-card");
  message.append(element("h3", "", "What they shared"));
  message.append(element("p", "", submission.message || "No additional message was included."));

  const interests = element("section", "admin-detail-card admin-detail-card-wide");
  interests.append(element("h3", "", "Trips and internships"));
  submission.interests.forEach(interest => interests.append(createInterestRow(submission, interest, "submission")));

  grid.append(
    profile,
    message,
    interests,
    createReplyComposer(submission, submission.id, "submission"),
    createReplyHistory(submission, "submission"),
    createDeletionPanel({
      title: "Delete this request",
      description: `Permanently removes this request, ${plural(submission.interests.filter(interest => interest.selectedInSubmission !== false).length, "linked interest")}, and ${plural(submission.replies.length, "saved reply")}. The applicant’s other records remain.`,
      buttonLabel: "Delete request permanently",
      promptMessage: `Delete the request from ${submission.firstName} ${submission.lastName}? This cannot be undone.`,
      path: `/submissions/${submission.id}`,
      successMessage: `The request from ${submission.firstName} ${submission.lastName} was permanently deleted.`,
    }),
  );
  fragment.append(grid);
  const workflow = element('section','admin-detail-card admin-detail-card-wide');
  grid.prepend(workflow);
  window.HSInquiries.panel(workflow,submission.id,api,w=>{
    const composer=grid.querySelector('[data-inquiry-reply]');
    if(w){composer.querySelector('[name=subject]').value='An invitation to '+w.trip_title;composer.querySelector('[name=message]').value=`Dear ${submission.firstName},\n\nWe would love to talk with you about joining ${w.trip_title}. Please reply to let us know whether you would like to explore this journey. This invitation does not reserve a place or create a financial commitment.\n\nHope Sojourns\n972-505-0171`;}
    composer.scrollIntoView({behavior:'smooth',block:'center'});composer.querySelector('[name=message]').focus();
  });
  submissionDetail.replaceChildren(fragment);
}

function renderPersonStats(person) {
  const stats = element("section", "admin-person-stats");
  const items = [
    [person.interests.length, "Interests"],
    [person.submissions.length, "Requests"],
    [person.replies.length, "Saved replies"],
    [person.teams.filter(team => team.assigned).length, "Teams"],
    [person.registrations.length, "Registrations"],
  ];
  items.forEach(([value, label]) => {
    const stat = element("article", "admin-person-stat");
    stat.append(element("strong", "", String(value)), element("span", "", label));
    stats.append(stat);
  });
  return stats;
}

function renderSubmissionHistory(person) {
  const section = element("section", "admin-detail-card admin-detail-card-wide");
  section.append(element("h3", "", "Complete request history"));
  const history = element("div", "admin-submission-history");
  person.submissions.forEach((submission, index) => {
    const record = element("article", "admin-submission-record");
    const header = element("header");
    const title = index === 0 ? "Most recent request" : `Earlier request ${person.submissions.length - index}`;
    header.append(element("h4", "", title), element("time", "", formatDate(submission.createdAt)));
    const selected = element("div", "admin-request-interests");
    appendInterests(selected, submission.interests, submission.interests.length);
    const shared = element("div", "admin-record-message");
    shared.append(element("strong", "", "What they shared"));
    shared.append(element("p", "", submission.message || "No additional message was included."));
    const meta = element("div", "admin-record-meta");
    meta.append(
      element("span", "", `Preferred timing: ${submission.preferredTiming || "Not provided"}`),
      element("span", "", `How they heard about us: ${submission.referralSourceLabel || "Not provided"}`),
      element("span", "", `Referral details: ${submission.referralDetail || "Not provided"}`),
      element("span", "", `Consent: ${formatDate(submission.consentAt)}`),
      element("span", "", `Source: ${submission.sourcePage || "Not recorded"}`),
    );
    record.append(header, selected, shared, meta);
    history.append(record);
  });
  if (!person.submissions.length) history.append(element("p", "admin-reply-help", "No requests are recorded for this person."));
  section.append(history);
  return section;
}

function renderRegistrations(person) {
  if (!person.registrations.length) return null;
  const section = element("section", "admin-detail-card admin-detail-card-wide");
  section.append(element("h3", "", "Trip registration history"));
  const list = element("div", "admin-submission-history");
  person.registrations.forEach(registration => {
    const record = element("article", "admin-submission-record");
    const header = element("header");
    header.append(element("h4", "", registration.title), statusPill(registration.status));
    record.append(header, detailList([
      ["Location", registration.location],
      ["Started", formatDate(registration.startedAt)],
      ["Submitted", formatDate(registration.submittedAt)],
      ["Last updated", formatDate(registration.updatedAt)],
    ]));
    const actions = element("div", "admin-record-actions");
    const remove = element("button", "admin-button admin-button-danger", "Delete application record");
    remove.type = "button";
    remove.addEventListener("click", async () => {
      const confirmation = window.prompt(`Permanently delete the ${registration.title} application record?\n\nType DELETE to confirm.`);
      if (confirmation === null) return;
      if (confirmation !== "DELETE") {
        detailStatus.textContent = "Nothing was deleted. Enter DELETE exactly to confirm permanent deletion.";
        return;
      }
      setBusy(remove, true, "Deleting…");
      try {
        await api(`/registrations/${registration.id}`, { method: "DELETE" });
        detailStatus.textContent = "The application record was permanently deleted.";
        await Promise.all([loadPersonDetail(person.id), loadRecords()]);
      } catch (error) {
        detailStatus.textContent = error.message;
        setBusy(remove, false);
      }
    });
    actions.append(remove);
    record.append(actions);
    list.append(record);
  });
  section.append(list);
  return section;
}

function editorField(labelText, name, value = "", options = {}) {
  const label = element("label", options.wide ? "admin-editor-wide" : "");
  label.append(element("span", "", labelText));
  const control = options.multiline ? document.createElement("textarea") : document.createElement("input");
  control.name = name;
  control.value = value || "";
  if (!options.multiline) control.type = options.type || "text";
  if (options.maximum) control.maxLength = options.maximum;
  if (options.required) control.required = true;
  if (options.placeholder) control.placeholder = options.placeholder;
  if (options.multiline) control.rows = options.rows || 4;
  label.append(control);
  return label;
}

function editorSelect(labelText, name, choices, selectedValue) {
  const label = element("label");
  label.append(element("span", "", labelText));
  const select = document.createElement("select");
  select.name = name;
  choices.forEach(([value, text]) => {
    const option = element("option", "", text);
    option.value = value;
    option.selected = value === selectedValue;
    select.append(option);
  });
  label.append(select);
  return label;
}

function editorCheckboxGroup(title, name, choices, selectedValues = []) {
  const fieldset = element("fieldset", "admin-editor-options admin-editor-wide");
  fieldset.append(element("legend", "", title));
  const choicesShell = element("div", "admin-editor-choice-grid");
  choices.forEach(choice => {
    const value = choice.value ?? choice[0];
    const text = choice.label ?? choice[1];
    const label = element("label", "admin-team-assignment-choice");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.value = value;
    input.checked = selectedValues.includes(value);
    label.append(input, element("span", "", text));
    if (name === "contactTypes" && value === "portal_access") {
      input.disabled = true;
      label.classList.add("admin-managed-category");
      label.tabIndex = 0;
      label.setAttribute("role", "button");
      label.setAttribute("aria-label", "Portal Access — managed in Users & access requests");
      const explain = event => {
        event.preventDefault();
        window.alert("Save the contact first, then add access through Account & settings → Users & access requests.");
      };
      label.addEventListener("click", explain);
      label.addEventListener("keydown", event => { if (["Enter", " "].includes(event.key)) explain(event); });
    }
    choicesShell.append(label);
  });
  fieldset.append(choicesShell);
  if (name === "contactTypes") {
    const help = element("p", "", "Portal Access is managed automatically. Save the contact first, then grant access through ");
    const link = element("a", "", "Account & settings → Users & access requests");
    link.href = "/admin/account/#users";
    help.append(link, ". Board Member does not grant portal permissions.");
    fieldset.append(help);
  }
  return fieldset;
}

function contactEditorOptions(person) {
  if (person?.options) return person.options;
  const options = state.filterOptions || {};
  return {
    contactTypes: options.contactTypes || Object.entries(CONTACT_TYPE_LABELS).map(([value, label]) => ({ value, label })),
    contactAreas: options.contactAreas || [["mission", "Mission"], ["intern", "Intern"], ["corporate", "Corporate"]].map(([value, label]) => ({ value, label })),
    trips: (options.opportunities || []).filter(item => item.kind === "trip"),
  };
}

function renderContactEditor(person = null) {
  const options = contactEditorOptions(person);
  const fragment = document.createDocumentFragment();
  const intro = element("section", "admin-detail-hero");
  const copy = element("div");
  copy.append(element("h3", "", person ? `Edit ${person.firstName} ${person.lastName}` : "Add a contact"));
  copy.append(element("p", "", "Keep the master list useful by recording at least an email address or cell number. A contact can have more than one type, area, language, and trip."));
  intro.append(copy);
  fragment.append(intro);

  const form = element("form", "admin-detail-card admin-detail-card-wide admin-contact-editor");
  const fields = element("div", "admin-editor-grid");
  fields.append(
    editorField("First name", "firstName", person?.firstName, { required: true, maximum: 80 }),
    editorField("Last name", "lastName", person?.lastName, { required: !person?.meetingMinimal, maximum: 80 }),
    editorField("Preferred name", "preferredName", person?.preferredName, { maximum: 80 }),
    editorField("Organization", "organization", person?.organization, { maximum: 160 }),
    editorField("Email address", "email", person?.email, { type: "email", maximum: 254 }),
    editorField("Cell number", "phone", person?.phone, { type: "tel", maximum: 40 }),
    editorSelect("Preferred contact", "contactPreference", [["email", "Email"], ["phone", "Phone"]], person?.contactPreference || "email"),
    editorSelect("Contact status", "contactStatus", [["active", "Active"], ["inactive", "Inactive"]], person?.contactStatus || "active"),
    editorField("Website", "website", person?.website, { type: "url", maximum: 300, placeholder: "https://" }),
    editorField("Background, skills, or areas of experience", "fieldOfStudy", person?.fieldOfStudy, { maximum: 160 }),
    editorField("Address line 1", "addressLine1", person?.addressLine1, { maximum: 160 }),
    editorField("Address line 2", "addressLine2", person?.addressLine2, { maximum: 160 }),
    editorField("City", "city", person?.city, { maximum: 100 }),
    editorField("State / province / region", "region", person?.region, { maximum: 100 }),
    editorField("Postal code", "postalCode", person?.postalCode, { maximum: 30 }),
    editorField("Country", "country", person?.country, { maximum: 100 }),
    editorField("Last contacted", "lastContactedAt", person?.lastContactedAt?.slice(0, 10), { type: "date" }),
    editorField("Last contacted notes", "lastContactedNote", person?.lastContactedNote, { maximum: 50, placeholder: "Brief follow-up note" }),
    editorField("Languages spoken (separate with commas)", "languages", person?.languages?.join(", "), { maximum: 800, wide: true }),
    editorCheckboxGroup("Contact types", "contactTypes", options.contactTypes || [], person?.contactTypes || []),
    editorCheckboxGroup("Hope Sojourns areas", "areas", options.contactAreas || [], person?.areas || []),
    editorCheckboxGroup("Trips connected to this contact", "tripIds", (options.trips || []).map(trip => ({
      value: trip.id,
      label: `${trip.title}${trip.location ? ` — ${trip.location}` : ""}`,
    })), person?.trips?.map(trip => trip.id) || []),
    editorField("Notes", "notes", person?.notes, { multiline: true, maximum: 5000, rows: 6, wide: true }),
  );
  const additional=window.HSTravelerProfile.additionalData(person?.id,person?person.firstName+' '+person.lastName:'');additional.classList.add('admin-editor-wide');fields.append(additional);
  const actions = element("div", "admin-editor-actions admin-editor-wide");
  const cancel = element("button", "admin-button admin-button-quiet", "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => person ? loadPersonDetail(person.id) : submissionDialog.close());
  const save = element("button", "admin-button admin-button-primary", person ? "Save contact" : "Create contact");
  save.type = "submit";
  actions.append(cancel, save);
  fields.append(actions);
  form.append(fields);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    setBusy(save, true, person ? "Saving…" : "Creating…");
    detailStatus.textContent = "";
    const formData = new FormData(form);
    const body = Object.fromEntries(["firstName", "lastName", "preferredName", "organization", "email", "phone", "contactPreference", "contactStatus", "website", "fieldOfStudy", "addressLine1", "addressLine2", "city", "region", "postalCode", "country", "lastContactedAt", "lastContactedNote", "notes"].map(name => [name, String(formData.get(name) || "")]));
    body.languages = String(formData.get("languages") || "").split(",").map(item => item.trim()).filter(Boolean);
    body.contactTypes = formData.getAll("contactTypes");
    body.areas = formData.getAll("areas");
    body.tripIds = formData.getAll("tripIds");
    try {
      const { result } = await api(person ? `/people/${person.id}` : "/people", {
        method: person ? "PUT" : "POST",
        body,
      });
      detailStatus.textContent = person ? "Contact saved." : "Contact created.";
      await loadRecords();
      await openPerson(result.personId);
    } catch (error) {
      detailStatus.textContent = error.message;
      setBusy(save, false);
    }
  });
  fragment.append(form);
  submissionDetail.replaceChildren(fragment);
}

function createTeamAssignments(person) {
  const section = element("section", "admin-detail-card");
  section.append(element("h3", "", "Team assignments"));
  if (!person.teams.length) {
    section.append(element("p", "admin-reply-help", "No teams have been created yet. Use the Teams tab to create one."));
    return section;
  }
  const form = element("form", "admin-team-assignment-form");
  const list = element("div", "admin-team-assignment-list");
  person.teams.forEach(team => {
    const choice = element("label", "admin-team-assignment-choice");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "teamIds";
    checkbox.value = team.id;
    checkbox.checked = Boolean(team.assigned);
    checkbox.disabled = team.status !== "active" && !team.assigned;
    const copy = element("span");
    copy.append(element("strong", "", team.name));
    copy.append(element("small", "", team.status === "active" ? (team.description || "Active team") : "Archived team"));
    choice.append(checkbox, copy);
    list.append(choice);
  });
  const save = element("button", "admin-button admin-button-primary", "Save team assignments");
  save.type = "submit";
  form.append(list, save);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    setBusy(save, true, "Saving…");
    detailStatus.textContent = "";
    try {
      const teamIds = [...form.querySelectorAll("input[name='teamIds']:checked")].map(input => input.value);
      await api(`/people/${person.id}/teams`, { method: "POST", body: { teamIds } });
      detailStatus.textContent = "Team assignments saved.";
      await Promise.all([loadPersonDetail(person.id), loadRecords()]);
    } catch (error) {
      detailStatus.textContent = error.message;
    } finally {
      setBusy(save, false);
    }
  });
  section.append(form);
  return section;
}

function renderContactGiving(giving) {
  const section = element("section", "admin-detail-card admin-detail-card-wide");
  section.append(element("h3", "", "Giving · Past two years"));
  section.append(element("p", "admin-reply-help", `${formatDate(giving.startDate, false)} – ${formatDate(giving.endDate, false)} · Recorded gifts linked to this contact. Amounts are before processing fees; donor splits show only this person's share.`));
  section.append(detailList([["Total giving", formatMoney(giving.total)], ["Number of gifts", String(giving.gifts.length)]]));
  if (!giving.gifts.length) {
    section.append(element("p", "admin-reply-help", "No giving is recorded for this contact during the past two years."));
    return section;
  }
  const table = element("table", "admin-import-table");
  table.append(element("caption", "", "Giving history, newest first"));
  const head = document.createElement("thead"), headings = document.createElement("tr");
  for (const label of ["Date", "Amount", "Payment method", "Purpose / trip", "Notes", "Thank-you"]) {
    const cell = element("th", "", label); cell.scope = "col"; headings.append(cell);
  }
  head.append(headings);
  const body = document.createElement("tbody");
  for (const gift of giving.gifts) {
    const row = document.createElement("tr");
    for (const value of [formatDate(gift.date, false), formatMoney(gift.amount), gift.paymentMethod,
      [gift.category || titleCase(gift.purpose), gift.tripTitle].filter(Boolean).join(" · "), gift.note || "—"]) {
      row.append(element("td", "", value));
    }
    const thanksCell=element('td','');
    thanksCell.append(window.HsGiftThanks.button(api,gift.id,gift.personId,!!gift.thanksSentAt,gift.thanksSentAt));
    row.append(thanksCell);
    body.append(row);
  }
  table.append(head, body);
  section.append(prepareResponsiveTable(table));
  return section;
}

function renderRelatedContacts(person) {
  const section=element('section','admin-detail-card admin-detail-card-wide');
  section.append(element('h3','','Related contacts'),element('p','admin-reply-help','Relationships appear on both contact cards. Giving remains separate for each person.'));
  const content=element('div'),status=element('p','admin-reply-help','Loading relationships…');
  status.setAttribute('role','status');section.append(content,status);
  const path=`/people/${person.id}/relationships`;
  const labels={spouse:'Spouse',parent:'Parent',child:'Child',sibling:'Sibling',other:'Other'};
  async function refresh(){
    try{
      const {result}=await api(path);content.replaceChildren();status.textContent='';
      if(!result.relationships.length)content.append(element('p','admin-reply-help','No related contacts have been linked.'));
      for(const related of result.relationships){
        const row=element('div','admin-linked-record'),copy=element('div');
        copy.append(element('strong','',`${related.firstName} ${related.lastName}`),element('span','',`${labels[related.relationship]} · ${related.email||related.phone||'No contact details'}`));
        const open=element('button','admin-button admin-button-outline','Open contact');open.type='button';open.addEventListener('click',()=>openPerson(related.id));row.append(copy,open);
        if(result.canEdit){const remove=element('button','admin-button admin-button-quiet','Remove relationship');remove.type='button';remove.addEventListener('click',async()=>{
          if(!window.confirm(`Remove the relationship with ${related.firstName} ${related.lastName}? Both contacts and their giving will remain.`))return;
          remove.disabled=true;try{await api(path,{method:'DELETE',body:{personId:related.id}});await refresh();}catch(e){status.textContent=e.message;remove.disabled=false;}
        });row.append(remove);}content.append(row);
      }
      const sharedLabel=element('label','admin-reply-help'),shared=document.createElement('input');shared.type='checkbox';shared.checked=result.emailShared;shared.disabled=!result.canEdit;
      sharedLabel.append(shared,document.createTextNode(' This contact’s email is shared with another person'));
      content.append(sharedLabel,element('p','admin-reply-help','Mark shared email even if the other person is not in Contacts yet. Gifts using it require donor review.'));
      shared.addEventListener('change',async()=>{shared.disabled=true;try{await api(path,{method:'PUT',body:{emailShared:shared.checked}});status.textContent='Shared-email preference saved.';}catch(e){shared.checked=!shared.checked;status.textContent=e.message;}finally{shared.disabled=false;}});
      if(!result.canEdit)return;
      const form=element('form','admin-editor-grid');
      const searchLabel=editorField('Find an existing contact','relatedSearch','',{maximum:100});
      const search=searchLabel.querySelector('input'),find=element('button','admin-button admin-button-outline','Search contacts');find.type='button';
      const choiceLabel=element('label','admin-editor-field'),choice=document.createElement('select');choice.required=true;choice.setAttribute('aria-label','Related person');choiceLabel.append(element('span','','Related person'),choice);
      const typeLabel=element('label','admin-editor-field'),type=document.createElement('select');
      type.setAttribute('aria-label',`Their relationship to ${person.preferredName||person.firstName}`);
      typeLabel.append(element('span','',`Their relationship to ${person.preferredName||person.firstName}`),type);
      for(const [value,label] of Object.entries(labels)){const option=element('option','',label);option.value=value;type.append(option);}
      const save=element('button','admin-button admin-button-primary','Save relationship');save.type='submit';save.disabled=true;
      find.addEventListener('click',async()=>{
        find.disabled=true;save.disabled=true;choice.replaceChildren();
        try{const {result:found}=await api(`/people?similar=1&search=${encodeURIComponent(search.value.trim())}&pageSize=50&sort=name_asc`);
          const blank=element('option','','Choose a contact');blank.value='';choice.append(blank);
          for(const p of found.people.filter(p=>p.id!==person.id)){const option=element('option','',`${p.firstName} ${p.lastName} · ${p.email||p.phone||'No contact details'}`);option.value=p.id;choice.append(option);}
          save.disabled=choice.options.length<2;status.textContent=save.disabled?'No matching contacts. Add a contact first, then link them here.':found.pagination.total>50?'Showing the first 50 matches. Narrow your search if needed.':'Choose the person and how they are related.';
        }catch(e){status.textContent=e.message;}finally{find.disabled=false;}
      });
      choice.addEventListener('change',()=>{const existing=result.relationships.find(r=>r.id===choice.value);if(existing)type.value=existing.relationship;});
      form.append(searchLabel,find,choiceLabel,typeLabel,save);
      form.addEventListener('submit',async event=>{event.preventDefault();save.disabled=true;try{await api(path,{method:'POST',body:{personId:choice.value,relationship:type.value}});await refresh();status.textContent='Relationship saved on both contact cards.';}catch(e){status.textContent=e.message;save.disabled=false;}});
      content.append(form);
    }catch(e){status.textContent=e.message;}
  }
  refresh();return section;
}

function renderPersonDetail(person) {
  const fragment = document.createDocumentFragment();
  const hero = createContactHero(person, "Latest activity", formatDate(person.submissions[0]?.createdAt || person.updatedAt));
  const edit = element("button", "admin-button admin-button-primary", "Edit contact");
  edit.type = "button";
  edit.addEventListener("click", () => {
    detailEyebrow.textContent = "Master contact list";
    detailTitle.textContent = "Edit contact";
    renderContactEditor(person);
  });
  hero.append(edit);
  if(person.awaitingInterestId)hero.append(interestReplyButton(person));

  const followup=element('a','admin-button','Tasks & next contact date');followup.href='/admin/ministry/#tasks/'+encodeURIComponent(person.id);hero.append(followup);
  hero.append(renderPersonStats(person));
  fragment.append(hero);

  const grid = element("div", "admin-detail-grid");
  const profile = element("section", "admin-detail-card");
  profile.append(element("h3", "", "Contact profile"));
  const address = [person.addressLine1, person.addressLine2, [person.city, person.region, person.postalCode].filter(Boolean).join(", "), person.country].filter(Boolean).join(" · ");
  profile.append(detailList([
    ["Preferred name", person.preferredName],
    ["Contact type", person.contactTypes.map(contactTypeLabel).join(", ")],
    ["Status", titleCase(person.contactStatus)],
    ["Preferred contact", titleCase(person.contactPreference)],
    ...(person.email ? [["Email address", person.email]] : []),
    ...(person.phone ? [["Phone number", person.phone]] : []),
    ["Organization", person.organization],
    ["Address", address],
    ["Languages", person.languages.join(", ")],
    ["Hope Sojourns areas", person.areas.map(titleCase).join(", ")],
    ["Background or experience", person.fieldOfStudy],
    ["Last contacted", formatDate(person.lastContactedAt?.slice(0, 10), false)],
    ["Last contacted notes", person.lastContactedNote],
    ["Added from", person.recordSource === "manual" ? "Admin portal" : "Website form"],
    ["First recorded", formatDate(person.createdAt)],
    ["Last updated", formatDate(person.updatedAt)],
  ]));
  if (person.website) {
    const website = element("a", "admin-profile-link", person.website);
    website.href = person.website;
    website.target = "_blank";
    website.rel = "noopener noreferrer";
    profile.append(website);
  }
  profile.append(window.HSTravelerProfile.additionalData(person.id,person.firstName+" "+person.lastName,!!window.MmtUser?.is_admin||window.MmtUser?.permissions?.contacts==="edit"));
  if (person.notes) profile.append(element("p", "admin-record-notes", person.notes));
  if (person.referrals?.length) {
    const referrals = element('section', '');
    referrals.append(element('h3', '', 'How they heard about us'), element('p', 'admin-reply-help', 'Visitor-supplied answers from accepted inquiries, earliest first. Later requests preserve earlier referral history.'));
    for (const referral of person.referrals) {
      const entry = element('article', 'admin-linked-record'), copy = element('div');
      copy.append(element('strong', '', referral.referralSourceLabel), element('span', '', formatDate(referral.createdAt)));
      if (referral.referralDetail) copy.append(element('p', 'admin-record-notes', referral.referralDetail));
      const open = element('button', 'admin-button admin-button-outline', 'Open source inquiry');
      open.type = 'button';
      open.addEventListener('click', () => openSubmission(referral.submissionId));
      entry.append(copy, open); referrals.append(entry);
    }
    profile.append(referrals);
  }
  if(person.rejectionNotes?.length){
    const reviews=element('section','');reviews.append(element('h3','','Traveler review notes'));
    reviews.append(element('p','admin-reply-help','Past rejection decisions remain here for review before future trips. A full trip uses Waitlisted, not Rejected.'));
    for(const note of person.rejectionNotes){const entry=element('article','admin-linked-record'),copy=element('div');copy.append(element('strong','',`Rejected — ${note.trip_title}`),element('span','',`${formatDate(note.created_at)} · ${note.reviewer_name}`),element('p','admin-record-notes',note.reason));entry.append(copy);reviews.append(entry);}
    profile.append(reviews);
  }


  const ministries = element("section", "admin-detail-card");
  ministries.append(element("h3", "", "Ministry relationships"));
  if (person.ministries.length) {
    person.ministries.forEach(ministry => {
      const row = element("div", "admin-linked-record");
      const copy = element("div");
      copy.append(element("strong", "", ministry.name), element("span", "", [ministry.role, ministry.isPrimary ? "Primary contact" : ""].filter(Boolean).join(" · ") || titleCase(ministry.status)));
      const open = element("button", "admin-button admin-button-outline", "Open ministry");
      open.type = "button";
      open.addEventListener("click", () => openMinistry(ministry.id));
      row.append(copy, open);
      ministries.append(row);
    });
  } else ministries.append(element("p", "admin-reply-help", "This contact is not connected to a ministry."));

  const interests = element("section", "admin-detail-card admin-detail-card-wide");
  interests.append(element("h3", "", "All trips and internships"));
  if (person.trips.length) {
    const connected = element("div", "admin-request-interests");
    person.trips.forEach(trip => connected.append(element("span", "admin-interest-pill", `Contact trip · ${trip.title}`)));
    interests.append(connected);
  }
  person.interests.forEach(interest => interests.append(createInterestRow(person, interest, "person")));
  if (!person.interests.length && !person.trips.length) interests.append(element("p", "admin-reply-help", "No trips or interests are recorded for this person."));

  grid.append(profile, ministries, renderRelatedContacts(person));
  if(window.HSMeetingProfiles)grid.append(window.HSMeetingProfiles.section('person',person.id));
  if (person.giving?.gifts?.length > 0) grid.append(renderContactGiving(person.giving));
  if (person.canViewJourneyHistory) {
    const history=element('section','admin-detail-card admin-detail-card-wide');
    history.append(element('h3','','Journey history'));
    history.append(element('p','admin-reply-help','Dated trip memberships, including current status. Contact journey interests do not by themselves mean the person traveled.'));
    for(const trip of person.journeyHistory || []) {
      const row=element('div','admin-linked-record'),copy=element('div');
      copy.append(element('strong','',trip.title),element('span','',`${formatDate(trip.start_date,false)} – ${formatDate(trip.end_date,false)} · ${titleCase(trip.role)} · ${titleCase(trip.member_status)} · Trip ${titleCase(trip.trip_status)}`));
      const link=element('a','admin-button admin-button-outline','Open trip');link.href='/admin/trips/?trip='+encodeURIComponent(trip.id);
      row.append(copy,link);history.append(row);
    }
    if(!person.journeyHistory?.length)history.append(element('p','admin-reply-help','No dated trip memberships recorded.'));
    grid.append(history);
  }
  grid.append(createTeamAssignments(person), interests, renderSubmissionHistory(person));
  const registrations = renderRegistrations(person);
  if (registrations) grid.append(registrations);
  grid.append(
    renderPersonEmailHistory(person),
    createReplyHistory(person, "person"),
    createDeletionPanel({
      title: "Delete this contact and all records",
      description: `Permanently removes the contact, ${plural(person.submissions.length, "request")}, ${plural(person.interests.length, "interest")}, ${plural(person.replies.length, "saved reply")}, ${plural(person.registrations.length, "registration")}, and every team or ministry connection.`,
      buttonLabel: "Delete contact permanently",
      promptMessage: `Delete ${person.firstName} ${person.lastName} and all information connected to this contact? This cannot be undone.`,
      path: `/people/${person.id}`,
      successMessage: `${person.firstName} ${person.lastName} and all connected records were permanently deleted.`,
    }),
  );
  fragment.append(grid);
  submissionDetail.replaceChildren(fragment);
}

function interestReplyButton(person){
  const button=element('button','admin-button admin-button-primary','Interest awaiting reply');button.type='button';
  button.disabled=!!window.MmtUser&&!window.MmtUser.is_admin&&window.MmtUser.permissions?.contacts!=='edit';
  button.addEventListener('click',()=>window.HSContactEmail.open(async(path,options)=>(await api(path,options)).result,[person.id],button));
  return button;
}

function renderPersonEmailHistory(person){
  const section=element('section','admin-detail-card admin-detail-card-wide admin-contact-email-history');
  section.append(element('h3','','Contact email history'),element('p','admin-reply-help',person.lastEmailSentAt?`${plural(person.emailSentCount,'email')} accepted for delivery. Latest: ${formatDate(person.lastEmailSentAt)}.`:'No group emails have been accepted for delivery for this contact.'));
  section.append(element('p','admin-reply-help','Accepted for delivery confirms provider acceptance, not receipt. Test captures, failed attempts, and uncertain deliveries do not count as sent.'));
  for(const mail of person.contactEmails||[]){
    const entry=element('details'),label=mail.status==='sent'?`Accepted for delivery ${formatDate(mail.sentAt)}`:mail.status==='captured'?'Test capture only — no email sent':titleCase(mail.status);
    entry.append(element('summary','',`${mail.subject} · ${label}`),element('pre','admin-contact-email-message',mail.message));window.HSContactEmail.attachmentLinks(entry,mail);section.append(entry);
  }
  const history=element('button','admin-button admin-button-outline','View all contact emails');history.type='button';
  history.addEventListener('click',()=>window.HSContactEmail.history(async(path,options)=>(await api(path,options)).result,history,person.id));section.append(history);
  return section;
}

window.addEventListener('hs-contact-email-saved',event=>{
  loadRecords();
  if(submissionDialog.open&&event.detail.personIds.includes(state.currentRecordId))loadPersonDetail(state.currentRecordId);
});

function openTeamEmail(team) {
  const emails = [...new Set(team.members.map(member => member.email).filter(Boolean))];
  if (!emails.length) {
    detailStatus.textContent = "Add at least one team member before opening a team email.";
    return;
  }
  detailStatus.textContent = `Opening your email app with ${plural(emails.length, "address")} in the To field.`;
  window.location.href = `mailto:${emails.join(",")}`;
}

function createTeamMemberCard(team, member) {
  const card = element("article", "admin-team-member");
  const identity = element("div");
  identity.append(element("h4", "", `${member.firstName} ${member.lastName}`));
  identity.append(element("small", "", `Assigned ${formatDate(member.assignedAt, false)}`));
  identity.append(element("small", "", member.fieldOfStudy || "Background or experience not provided"));

  const contact = element("div", "admin-team-member-contact");
  if (member.email) {
    const email = element("a", "", member.email);
    email.href = `mailto:${member.email}`;
    contact.append(email);
  } else contact.append(element("span", "", "Email not provided"));
  if (member.phone) {
    const phone = element("a", "", member.phone);
    phone.href = `tel:${member.phone.replace(/[^0-9+]/g, "")}`;
    contact.append(phone);
  } else {
    contact.append(element("span", "", "Cell phone not provided"));
  }
  contact.append(element("span", "", `Prefers ${titleCase(member.contactPreference).toLowerCase()} · ${plural(member.submissionCount, "request")} · ${plural(member.replyCount, "reply")}`));

  const interests = element("div", "admin-request-interests");
  appendInterests(interests, member.interests, 4);

  const actions = element("div", "admin-team-member-actions");
  const view = element("button", "admin-button admin-button-outline", "Full record");
  view.type = "button";
  view.addEventListener("click", () => openPerson(member.id));
  const remove = element("button", "admin-button admin-button-quiet", "Remove");
  remove.type = "button";
  remove.addEventListener("click", async () => {
    if (!window.confirm(`Remove ${member.firstName} ${member.lastName} from ${team.name}?`)) return;
    setBusy(remove, true, "Removing…");
    detailStatus.textContent = "";
    try {
      await api(`/teams/${team.id}/members/remove`, { method: "POST", body: { personId: member.id } });
      detailStatus.textContent = `${member.firstName} was removed from ${team.name}.`;
      await Promise.all([loadTeamDetail(team.id), loadRecords()]);
    } catch (error) {
      detailStatus.textContent = error.message;
    } finally {
      setBusy(remove, false);
    }
  });
  actions.append(view, remove);
  card.append(identity, contact, interests, actions);
  return card;
}

function renderTeamDetail(team) {
  const fragment = document.createDocumentFragment();
  const hero = element("section", "admin-detail-hero");
  const copy = element("div");
  copy.append(element("h3", "", team.name));
  copy.append(element("p", "", team.description || "No team description has been added yet."));
  copy.append(element("p", "", `Created ${formatDate(team.createdAt, false)}`));
  const actions = element("div", "admin-team-detail-actions");
  const emailTeam = element("button", "admin-button admin-button-primary", "Email entire team");
  emailTeam.type = "button";
  emailTeam.disabled = team.members.length === 0;
  emailTeam.addEventListener("click", () => openTeamEmail(team));
  actions.append(element("strong", "", plural(team.members.length, "member")), emailTeam);
  hero.append(copy, actions);
  fragment.append(hero);

  const grid = element("div", "admin-detail-grid");
  const emailNote = element("section", "admin-detail-card admin-detail-card-wide");
  emailNote.append(element("p", "admin-team-email-note", "The team email button opens this machine’s preferred email app and places every team member’s email address in the To field. All recipients will be able to see the other addresses."));

  const add = element("section", "admin-detail-card admin-detail-card-wide");
  add.append(element("h3", "", "Add an applicant"));
  if (team.availablePeople.length) {
    const form = element("form", "admin-team-add-form");
    const label = element("label");
    label.append(element("span", "", "Applicant"));
    const select = document.createElement("select");
    select.name = "personId";
    select.required = true;
    team.availablePeople.forEach(person => {
      const interests = person.interests?.map(interest => interest.title).slice(0, 3).join(", ") || "No interests recorded";
      const option = element("option", "", `${person.lastName}, ${person.firstName} — ${interests} — ${person.email} — ${person.phone || "No cell"}`);
      option.value = person.id;
      select.append(option);
    });
    label.append(select);
    const addButton = element("button", "admin-button admin-button-primary", "Add to team");
    addButton.type = "submit";
    form.append(label, addButton);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      setBusy(addButton, true, "Adding…");
      detailStatus.textContent = "";
      try {
        await api(`/teams/${team.id}/members`, { method: "POST", body: { personId: select.value } });
        detailStatus.textContent = "Applicant added to the team.";
        await Promise.all([loadTeamDetail(team.id), loadRecords()]);
      } catch (error) {
        detailStatus.textContent = error.message;
      } finally {
        setBusy(addButton, false);
      }
    });
    add.append(form);
  } else {
    add.append(element("p", "admin-reply-help", "Every applicant is already assigned to this team."));
  }

  const members = element("section", "admin-detail-card admin-detail-card-wide");
  members.append(element("h3", "", "Team members and submitted information"));
  const memberList = element("div", "admin-team-member-list");
  if (team.members.length) team.members.forEach(member => memberList.append(createTeamMemberCard(team, member)));
  else memberList.append(element("p", "admin-reply-help", "No applicants have been assigned to this team yet."));
  members.append(memberList);
  grid.append(
    emailNote,
    add,
    members,
    createDeletionPanel({
      title: "Delete this team",
      description: `Permanently removes the team and its ${plural(team.members.length, "assignment")}. Applicant records and submitted information remain in the portal.`,
      buttonLabel: "Delete team permanently",
      promptMessage: `Delete ${team.name}? Applicants will remain, but the team and all assignments to it will be removed. This cannot be undone.`,
      path: `/teams/${team.id}`,
      successMessage: `${team.name} was permanently deleted. Applicant records were kept.`,
    }),
  );
  fragment.append(grid);
  submissionDetail.replaceChildren(fragment);
}

function renderMinistryEditor(ministry) {
  const options = ministry.options || { trips: [] };
  const fragment = document.createDocumentFragment();
  const intro = element("section", "admin-detail-hero");
  const copy = element("div");
  copy.append(element("h3", "", `Edit ${ministry.name}`));
  copy.append(element("p", "", "Maintain the ministry’s contact information and connect the trips you share."));
  intro.append(copy);
  fragment.append(intro);

  const form = element("form", "admin-detail-card admin-detail-card-wide admin-contact-editor");
  const fields = element("div", "admin-editor-grid");
  fields.append(
    editorField("Ministry name", "name", ministry.name, { required: true, maximum: 160 }),
    editorSelect("Status", "status", [["active", "Active"], ["inactive", "Inactive"]], ministry.status),
    editorField("Email address", "email", ministry.email, { type: "email", maximum: 254 }),
    editorField("Phone number", "phone", ministry.phone, { type: "tel", maximum: 40 }),
    editorField("Website", "website", ministry.website, { type: "url", maximum: 300, placeholder: "https://" }),
    editorField("Address line 1", "addressLine1", ministry.addressLine1, { maximum: 160 }),
    editorField("Address line 2", "addressLine2", ministry.addressLine2, { maximum: 160 }),
    editorField("City", "city", ministry.city, { maximum: 100 }),
    editorField("State / province / region", "region", ministry.region, { maximum: 100 }),
    editorField("Postal code", "postalCode", ministry.postalCode, { maximum: 30 }),
    editorField("Country", "country", ministry.country, { maximum: 100 }),
    editorField("Description", "description", ministry.description, { multiline: true, maximum: 2000, rows: 4, wide: true }),
    editorCheckboxGroup("Trips with this ministry", "tripIds", (options.trips || []).map(trip => ({
      value: trip.id,
      label: `${trip.title}${trip.location ? ` — ${trip.location}` : ""}`,
    })), ministry.trips?.map(trip => trip.id) || []),
    editorField("Internal notes", "notes", ministry.notes, { multiline: true, maximum: 5000, rows: 6, wide: true }),
  );
  const actions = element("div", "admin-editor-actions admin-editor-wide");
  const cancel = element("button", "admin-button admin-button-quiet", "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => loadMinistryDetail(ministry.id));
  const save = element("button", "admin-button admin-button-primary", "Save ministry");
  save.type = "submit";
  actions.append(cancel, save);
  fields.append(actions);
  form.append(fields);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    setBusy(save, true, "Saving…");
    detailStatus.textContent = "";
    const formData = new FormData(form);
    const body = Object.fromEntries(["name", "status", "email", "phone", "website", "addressLine1", "addressLine2", "city", "region", "postalCode", "country", "description", "notes"].map(name => [name, String(formData.get(name) || "")]));
    body.tripIds = formData.getAll("tripIds");
    try {
      await api(`/ministries/${ministry.id}`, { method: "PUT", body });
      detailStatus.textContent = "Ministry saved.";
      await Promise.all([loadMinistryDetail(ministry.id), state.view === "ministries" ? loadMinistries() : Promise.resolve()]);
    } catch (error) {
      detailStatus.textContent = error.message;
      setBusy(save, false);
    }
  });
  fragment.append(form);
  submissionDetail.replaceChildren(fragment);
}

function createMinistryContactCard(ministry, contact) {
  const card = element("article", "admin-team-member");
  const identity = element("div");
  identity.append(element("h4", "", `${contact.firstName} ${contact.lastName}`));
  identity.append(element("small", "", [contact.role, contact.isPrimary ? "Primary contact" : ""].filter(Boolean).join(" · ") || "Ministry contact"));
  identity.append(element("small", "", contact.organization || "No organization recorded"));
  const contactInfo = element("div", "admin-team-member-contact");
  if (contact.email) {
    const email = element("a", "", contact.email);
    email.href = `mailto:${contact.email}`;
    contactInfo.append(email);
  } else contactInfo.append(element("span", "", "No email address"));
  if (contact.phone) {
    const phone = element("a", "", contact.phone);
    phone.href = `tel:${contact.phone.replace(/[^0-9+]/g, "")}`;
    contactInfo.append(phone);
  } else contactInfo.append(element("span", "", "No cell number"));
  const actions = element("div", "admin-team-member-actions");
  const view = element("button", "admin-button admin-button-outline", "Full contact");
  view.type = "button";
  view.addEventListener("click", () => openPerson(contact.id));
  const remove = element("button", "admin-button admin-button-quiet", "Remove link");
  remove.type = "button";
  remove.addEventListener("click", async () => {
    if (!window.confirm(`Remove ${contact.firstName} ${contact.lastName} from ${ministry.name}? The contact record will remain.`)) return;
    setBusy(remove, true, "Removing…");
    try {
      await api(`/ministries/${ministry.id}/contacts/remove`, { method: "POST", body: { personId: contact.id } });
      detailStatus.textContent = "The ministry connection was removed. The contact record was kept.";
      await loadMinistryDetail(ministry.id);
    } catch (error) {
      detailStatus.textContent = error.message;
      setBusy(remove, false);
    }
  });
  actions.append(view, remove);
  card.append(identity, contactInfo, actions);
  return card;
}

function renderMinistryDetail(ministry) {
  const fragment = document.createDocumentFragment();
  const hero = element("section", "admin-detail-hero");
  const copy = element("div");
  copy.append(element("h3", "", ministry.name), element("p", "", ministry.description || "No ministry description has been added yet."));
  const action = element("div", "admin-team-detail-actions");
  action.append(statusPill(ministry.status));
  const edit = element("button", "admin-button admin-button-primary", "Edit ministry");
  edit.type = "button";
  edit.addEventListener("click", () => {
    detailEyebrow.textContent = "Partner ministries";
    detailTitle.textContent = "Edit ministry";
    renderMinistryEditor(ministry);
  });
  action.append(edit);
  hero.append(copy, action);
  fragment.append(hero);

  const grid = element("div", "admin-detail-grid");
  if(window.HSMeetingProfiles)grid.append(window.HSMeetingProfiles.section('ministry',ministry.id));
  const profile = element("section", "admin-detail-card");
  profile.append(element("h3", "", "Ministry profile"));
  const address = [ministry.addressLine1, ministry.addressLine2, [ministry.city, ministry.region, ministry.postalCode].filter(Boolean).join(", "), ministry.country].filter(Boolean).join(" · ");
  profile.append(detailList([
    ["Address", address],
    ["Email", ministry.email],
    ["Phone", ministry.phone],
    ["Created", formatDate(ministry.createdAt)],
    ["Last updated", formatDate(ministry.updatedAt)],
  ]));
  if (ministry.website) {
    const website = element("a", "admin-profile-link", ministry.website);
    website.href = ministry.website;
    website.target = "_blank";
    website.rel = "noopener noreferrer";
    profile.append(website);
  }
  if (ministry.notes) profile.append(element("p", "admin-record-notes", ministry.notes));

  const trips = element("section", "admin-detail-card");
  trips.append(element("h3", "", "Connected trips"));
  const tripList = element("div", "admin-request-interests");
  ministry.trips.forEach(trip => tripList.append(element("span", "admin-interest-pill", `${trip.title}${trip.location ? ` · ${trip.location}` : ""}`)));
  if (!ministry.trips.length) tripList.append(element("p", "admin-reply-help", "No trips are connected yet. Use Edit ministry to add them."));
  trips.append(tripList);

  const add = element("section", "admin-detail-card admin-detail-card-wide");
  add.append(element("h3", "", "Add a ministry contact"));
  if (ministry.availableContacts.length) {
    const form = element("form", "admin-team-add-form admin-ministry-contact-form");
    const contactLabel = element("label");
    contactLabel.append(element("span", "", "Contact"));
    const select = document.createElement("select");
    select.name = "personId";
    select.required = true;
    ministry.availableContacts.forEach(contact => {
      const option = element("option", "", `${contact.lastName}, ${contact.firstName} — ${contact.organization || contact.email || contact.phone || "Contact record"}`);
      option.value = contact.id;
      select.append(option);
    });
    contactLabel.append(select);
    const role = editorField("Role with ministry", "role", "", { maximum: 120, placeholder: "Director, coordinator, pastor…" });
    const primaryLabel = element("label", "admin-inline-check");
    const primary = document.createElement("input");
    primary.type = "checkbox";
    primary.name = "isPrimary";
    primaryLabel.append(primary, element("span", "", "Primary contact"));
    const addButton = element("button", "admin-button admin-button-primary", "Connect contact");
    addButton.type = "submit";
    form.append(contactLabel, role, primaryLabel, addButton);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      setBusy(addButton, true, "Connecting…");
      detailStatus.textContent = "";
      const formData = new FormData(form);
      try {
        await api(`/ministries/${ministry.id}/contacts`, {
          method: "POST",
          body: { personId: select.value, role: String(formData.get("role") || ""), isPrimary: primary.checked },
        });
        detailStatus.textContent = "Contact connected to the ministry.";
        await loadMinistryDetail(ministry.id);
      } catch (error) {
        detailStatus.textContent = error.message;
        setBusy(addButton, false);
      }
    });
    add.append(form);
  } else add.append(element("p", "admin-reply-help", "Every active contact is already linked. Add another contact from the Contacts tab if needed."));

  const contacts = element("section", "admin-detail-card admin-detail-card-wide");
  contacts.append(element("h3", "", "Ministry contacts"));
  const contactList = element("div", "admin-team-member-list");
  if (ministry.contacts.length) ministry.contacts.forEach(contact => contactList.append(createMinistryContactCard(ministry, contact)));
  else contactList.append(element("p", "admin-reply-help", "No people are connected to this ministry yet."));
  contacts.append(contactList);

  grid.append(
    profile,
    trips,
    contacts,
    add,
    createDeletionPanel({
      title: "Delete this ministry",
      description: `Permanently removes the ministry and its ${plural(ministry.contacts.length, "contact link")} and ${plural(ministry.trips.length, "trip link")}. Contact and trip records remain.`,
      buttonLabel: "Delete ministry permanently",
      promptMessage: `Delete ${ministry.name}? Linked contacts and trips will remain in the portal, but the ministry record cannot be recovered.`,
      path: `/ministries/${ministry.id}`,
      successMessage: `${ministry.name} was permanently deleted. Linked contacts and trips were kept.`,
    }),
  );
  fragment.append(grid);
  submissionDetail.replaceChildren(fragment);
}

async function loadMinistryDetail(ministryId) {
  detailStatus.textContent = "Loading ministry…";
  try {
    const { result } = await api(`/ministries/${ministryId}`);
    renderMinistryDetail(result.ministry);
    detailTitle.textContent = result.ministry.name;
    detailStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) detailStatus.textContent = error.message;
  }
}

async function openMinistry(ministryId) {
  state.currentRecordId = ministryId;
  submissionDetail.replaceChildren();
  detailEyebrow.textContent = "Partner ministry";
  detailTitle.textContent = "Ministry details";
  if (!submissionDialog.open) submissionDialog.showModal();
  await loadMinistryDetail(ministryId);
}

async function loadTeamDetail(teamId) {
  detailStatus.textContent = "Loading team…";
  try {
    const { result } = await api(`/teams/${teamId}`);
    renderTeamDetail(result.team);
    detailTitle.textContent = result.team.name;
    detailStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) detailStatus.textContent = error.message;
  }
}

async function openTeam(teamId) {
  state.currentRecordId = teamId;
  submissionDetail.replaceChildren();
  detailEyebrow.textContent = "Complete team record";
  detailTitle.textContent = "Team details";
  if (!submissionDialog.open) submissionDialog.showModal();
  await loadTeamDetail(teamId);
}

async function loadSubmissionDetail(submissionId) {
  detailStatus.textContent = "Loading request…";
  try {
    const { result } = await api(`/submissions/${submissionId}`);
    renderSubmissionDetail(result.submission);
    detailTitle.textContent = `${result.submission.firstName} ${result.submission.lastName}`;
    detailStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) detailStatus.textContent = error.message;
  }
}

async function loadPersonDetail(personId) {
  detailStatus.textContent = "Loading complete record…";
  try {
    const { result } = await api(`/people/${personId}`);
    renderPersonDetail(result.person);
    detailTitle.textContent = `${result.person.firstName} ${result.person.lastName}`;
    detailStatus.textContent = "";
  } catch (error) {
    if (error.status !== 401) detailStatus.textContent = error.message;
  }
}

async function openSubmission(submissionId) {
  state.currentRecordId = submissionId;
  submissionDetail.replaceChildren();
  detailEyebrow.textContent = "Individual request";
  detailTitle.textContent = "Request details";
  if (!submissionDialog.open) submissionDialog.showModal();
  await loadSubmissionDetail(submissionId);
}

async function openPerson(personId) {
  state.currentRecordId = personId;
  submissionDetail.replaceChildren();
  detailEyebrow.textContent = "Complete person record";
  detailTitle.textContent = "Everything gathered";
  if (!submissionDialog.open) submissionDialog.showModal();
  await loadPersonDetail(personId);
}

function contactImportFormData(file) {
  const formData = new FormData();
  formData.append("file", file, file.name);
  return formData;
}

function resetContactImport(focusFile = false) {
  contactImportForm.reset();
  state.contactImportFile = null;
  contactImportPreview.hidden = true;
  contactImportTableShell.replaceChildren();
  contactImportStatus.textContent = "";
  contactImportStatus.classList.remove("is-success");
  commitContactImportButton.disabled = false;
  commitContactImportButton.textContent = "Import valid rows";
  if (focusFile) contactImportFile.focus();
}

function renderContactImportRows(rows, committed) {
  const table = element("table", "admin-import-table");
  table.append(element("caption", "", committed ? "Contact spreadsheet import results" : "Contact spreadsheet import preview"));
  const head = document.createElement("thead");
  const headingRow = document.createElement("tr");
  for (const label of ["Row", "Action", "Contact", "Review details"]) headingRow.append(element("th", "", label));
  head.append(headingRow);
  const body = document.createElement("tbody");
  for (const item of rows) {
    const row = document.createElement("tr");
    if (item.action === "error") row.classList.add("admin-import-row-error");
    row.append(element("td", "", String(item.rowNumber)));

    const actionCell = document.createElement("td");
    const actionLabel = item.action === "error"
      ? "Needs correction"
      : committed
        ? item.action === "create" ? "Created" : "Updated"
        : item.action === "create" ? "Create" : "Update";
    actionCell.append(element("span", `admin-import-action admin-import-action-${item.action}`, actionLabel));
    row.append(actionCell);

    const contactCell = element("td", "admin-import-contact");
    contactCell.append(element("strong", "", item.name || "Unnamed row"));
    if (item.email) contactCell.append(element("span", "", item.email));
    if (item.phone) contactCell.append(element("span", "", item.phone));
    row.append(contactCell);

    const detailsCell = document.createElement("td");
    const messages = element("ul", "admin-import-messages");
    if (item.matchedBy) messages.append(element("li", "", `Matched by ${item.matchedBy}.`));
    for (const warning of item.warnings || []) messages.append(element("li", "admin-import-message-warning", warning));
    for (const error of item.errors || []) messages.append(element("li", "admin-import-message-error", error));
    if (!messages.children.length) messages.append(element("li", "", item.action === "create" ? "Ready to add as a new contact." : "Ready to merge with the existing contact."));
    detailsCell.append(messages);
    row.append(detailsCell);
    body.append(row);
  }
  table.append(head, body);
  return prepareResponsiveTable(table);
}

function renderContactImportResult(result, committed = false) {
  contactImportFileName.textContent = result.fileName;
  contactImportCreates.textContent = String(result.creates || 0);
  contactImportUpdates.textContent = String(result.updates || 0);
  contactImportErrors.textContent = String(result.errors || 0);
  contactImportHelp.textContent = committed
    ? `${plural(result.created || 0, "new contact")} added and ${plural(result.updated || 0, "contact")} updated. Rows needing correction were not saved.`
    : "Rows needing correction are skipped. Blank cells do not erase existing contact details, and list values are merged.";
  contactImportTableShell.replaceChildren(renderContactImportRows(result.rows || [], committed));
  contactImportPreview.hidden = false;
  commitContactImportButton.disabled = committed || !result.canImport;
  commitContactImportButton.textContent = committed ? "Import complete" : "Import valid rows";
  contactImportPreview.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function selectedContactImportFile() {
  const file = contactImportFile.files?.[0];
  if (!file) throw new Error("Choose the completed Excel or CSV spreadsheet.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Choose a spreadsheet smaller than 2 MB.");
  if (!/\.(xlsx|csv)$/i.test(file.name)) throw new Error("Choose an Excel .xlsx file or a CSV version of the template.");
  return file;
}

importContactsButton.addEventListener("click", () => {
  resetContactImport();
  if (!contactImportDialog.open) contactImportDialog.showModal();
  contactImportFile.focus();
});

closeContactImportDialog.addEventListener("click", () => contactImportDialog.close());
contactImportDialog.addEventListener("close", () => resetContactImport());
contactImportFile.addEventListener("change", () => {
  state.contactImportFile = null;
  contactImportPreview.hidden = true;
  contactImportStatus.textContent = "";
  contactImportStatus.classList.remove("is-success");
});
chooseAnotherImportButton.addEventListener("click", () => resetContactImport(true));

contactImportForm.addEventListener("submit", async event => {
  event.preventDefault();
  contactImportStatus.classList.remove("is-success");
  contactImportStatus.textContent = "Checking every spreadsheet row…";
  setBusy(previewContactImportButton, true, "Reviewing…");
  try {
    const file = selectedContactImportFile();
    const { result } = await api("/contact-imports/preview", {
      method: "POST",
      body: contactImportFormData(file),
    });
    state.contactImportFile = file;
    renderContactImportResult(result.preview);
    contactImportStatus.textContent = result.preview.canImport
      ? "Review the actions below, then import the valid rows when ready."
      : "No rows are ready to import. Correct the listed items in Excel and review the file again.";
  } catch (error) {
    state.contactImportFile = null;
    contactImportPreview.hidden = true;
    contactImportStatus.textContent = error.message;
  } finally {
    setBusy(previewContactImportButton, false);
  }
});

commitContactImportButton.addEventListener("click", async () => {
  if (!state.contactImportFile) {
    contactImportStatus.textContent = "Review the spreadsheet again before importing it.";
    return;
  }
  contactImportStatus.classList.remove("is-success");
  contactImportStatus.textContent = "Saving valid contacts…";
  setBusy(commitContactImportButton, true, "Importing…");
  try {
    const { result } = await api("/contact-imports", {
      method: "POST",
      body: contactImportFormData(state.contactImportFile),
    });
    setBusy(commitContactImportButton, false);
    renderContactImportResult(result.import, true);
    contactImportStatus.classList.add("is-success");
    contactImportStatus.textContent = `Import complete: ${plural(result.import.created, "new contact")} and ${plural(result.import.updated, "updated contact")}.`;
    await loadPeople();
  } catch (error) {
    contactImportStatus.textContent = error.message;
    setBusy(commitContactImportButton, false);
  }
});

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = loginForm.querySelector("button[type='submit']");
  const rememberMe = loginForm.elements.rememberMe.checked;
  setBusy(submit, true, "Checking…");
  loginStatus.textContent = "Checking your user name and password…";
  try {
    const { result } = await api("/login", {
      method: "POST",
      body: {
        username: loginForm.elements.username.value,
        password: passwordInput.value,
        rememberMe,
      },
    });
    saveRememberMePreference(rememberMe);
    loginForm.reset();
    showDashboard(result);
  } catch (error) {
    loginStatus.textContent = error.message;
    passwordInput.value = "";
    passwordInput.focus();
  } finally {
    setBusy(submit, false);
  }
});

document.querySelector("#admin-signout").addEventListener("click", async event => {
  accountMenu.open = false;
  setBusy(event.currentTarget, true, "Signing out…");
  try { await api("/logout", { method: "POST", body: {} }); } catch { /* The local session is cleared regardless. */ }
  showLogin("You have signed out.");
  setBusy(event.currentTarget, false);
});

document.querySelectorAll("[data-password-toggle]").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.querySelector(`#${button.getAttribute("aria-controls")}`);
    if (!input) return;
    const revealing = input.type === "password";
    input.type = revealing ? "text" : "password";
    button.setAttribute("aria-pressed", String(revealing));
    button.setAttribute("aria-label", `${revealing ? "Hide" : "Show"} ${input.name === "password" ? "administrator" : input.name === "currentPassword" ? "current" : input.name === "newPassword" ? "new" : "confirmed"} password`);
    input.focus();
  });
});

document.querySelector("#open-change-password").addEventListener("click", () => {
  accountMenu.open = false;
  changePasswordForm.reset();
  resetPasswordVisibility(changePasswordForm);
  changePasswordStatus.classList.remove("is-success");
  changePasswordStatus.textContent = "";
  if (!changePasswordDialog.open) changePasswordDialog.showModal();
  currentPasswordInput.focus();
});

document.addEventListener("click", event => {
  if (accountMenu.open && !accountMenu.contains(event.target)) accountMenu.open = false;
});

changePasswordForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = changePasswordForm.querySelector("button[type='submit']");
  const formData = new FormData(changePasswordForm);
  changePasswordStatus.classList.remove("is-success");
  changePasswordStatus.textContent = "Updating the portal password…";
  setBusy(submit, true, "Updating…");
  try {
    await api("/password", {
      method: "POST",
      body: {
        currentPassword: String(formData.get("currentPassword") || ""),
        newPassword: String(formData.get("newPassword") || ""),
        confirmPassword: String(formData.get("confirmPassword") || ""),
      },
    });
    changePasswordStatus.classList.add("is-success");
    changePasswordStatus.textContent = "Password updated. Other signed-in devices have been logged out.";
    changePasswordForm.reset();
    resetPasswordVisibility(changePasswordForm);
  } catch (error) {
    changePasswordStatus.textContent = error.message;
    currentPasswordInput.focus();
  } finally {
    setBusy(submit, false);
  }
});

ledgerFilters.addEventListener("submit", event => {
  event.preventDefault();
  state.ledgerPage = 1;
  loadLedger();
});

document.querySelector("#reset-ledger-filters").addEventListener("click", () => {
  ledgerFilters.reset();
  state.ledgerPage = 1;
  loadLedger();
});

previousLedgerPage.addEventListener("click", () => {
  if (state.ledgerPage > 1) { state.ledgerPage -= 1; loadLedger(); }
});

nextLedgerPage.addEventListener("click", () => {
  if (state.ledgerPage < state.ledgerPages) { state.ledgerPage += 1; loadLedger(); }
});

addLedgerEntryButton.addEventListener("click", () => openLedgerEntryDialog());
for (const kind of ['income', 'expense']) {
  document.getElementById('add-ledger-' + kind).addEventListener('click', () => {
    openLedgerEntryDialog();
    ledgerEntryForm.elements.entryType.value = kind;
    ledgerEntryForm.elements.transactionPurpose.value = kind === 'income' ? 'donation' : 'general';
    ledgerEntryTitle.textContent = kind === 'income' ? 'Add income' : 'Add expense';
  });
}
document.querySelectorAll('[data-ledger-view]').forEach(button => button.addEventListener('click', () => {
  ledgerFilters.elements.entryType.value = button.dataset.ledgerView;
  state.ledgerPage = 1;
  loadLedger();
}));
closeLedgerEntryDialog.addEventListener("click", () => ledgerEntryDialog.close());
closeLedgerReceiptDialog.addEventListener("click", () => {
  if (!state.ledgerReceiptUploading) ledgerReceiptDialog.close();
});
ledgerReceiptDialog.addEventListener("cancel", event => {
  if (state.ledgerReceiptUploading) event.preventDefault();
});
ledgerReceiptDialog.addEventListener("close", () => {
  if (state.ledgerReceiptUploading) return;
  state.ledgerReceiptEntryId = "";
  state.ledgerReceiptFileCount = 0;
  ledgerReceiptCameraInput.value = "";
  ledgerReceiptFileInput.value = "";
  ledgerReceiptStatus.textContent = "";
  ledgerReceiptList.replaceChildren();
});
takeLedgerReceiptPhotoButton.addEventListener("click", () => {
  ledgerReceiptCameraInput.value = "";
  ledgerReceiptCameraInput.click();
});
chooseLedgerReceiptFilesButton.addEventListener("click", () => {
  ledgerReceiptFileInput.value = "";
  ledgerReceiptFileInput.click();
});
ledgerReceiptCameraInput.addEventListener("change", () => uploadLedgerReceiptFiles(ledgerReceiptCameraInput.files, { optimizePhonePhotos: true }));
ledgerReceiptFileInput.addEventListener("change", () => uploadLedgerReceiptFiles(ledgerReceiptFileInput.files));

ledgerEntryForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = ledgerEntryForm.querySelector("button[type='submit']");
  const formData = new FormData(ledgerEntryForm);
  setBusy(submit, true, "Saving…");
  ledgerEntryStatus.textContent = "";
  try {
    const editingEntryId = state.ledgerEditingEntryId;
    const entryPath = editingEntryId ? `/ledger/entries/${encodeURIComponent(editingEntryId)}` : "/ledger/entries";
    const {result:savedGift} = await api(entryPath, {
      method: editingEntryId ? "PUT" : "POST",
      body: {
        charitableAmount: String(formData.get("charitableAmount") || "").trim() ? Number(formData.get("charitableAmount")) : null,
        transactionDate: String(formData.get("transactionDate") || ""),
        entryType: String(formData.get("entryType") || ""),
        transactionPurpose: String(formData.get("transactionPurpose") || ""),
        paymentType: String(formData.get("paymentType") || ""),
        expenseCategory: String(formData.get("expenseCategory") || ""),
        amount: Number(formData.get("amount")),
        budgetCategory: String(formData.get("budgetCategory") || ""),
        name: String(formData.get("name") || ""),
        personId: String(formData.get("personId") || ""),
        note: String(formData.get("note") || ""),
        checkNumber: String(formData.get("checkNumber") || ""),
      },
    });
    ledgerEntryStatus.classList.add("is-success");
    ledgerEntryStatus.textContent = (editingEntryId ? "Ledger entry updated." : "Ledger entry saved.")+window.HsGiftThanks.summary(savedGift.thanks);
    await loadLedger();
    if(!savedGift.thanks?.some(t=>!['sent','captured'].includes(t.status)))setTimeout(() => ledgerEntryDialog.close(), 450);
  } catch (error) {
    ledgerEntryStatus.classList.remove("is-success");
    ledgerEntryStatus.textContent = error.message;
  } finally {
    setBusy(submit, false);
  }
});

exportLedgerButton.addEventListener("click", async () => {
  setBusy(exportLedgerButton, true, "Exporting…");
  ledgerStatus.textContent = "Preparing the complete Excel ledger…";
  try {
    const download = await apiDownload("/ledger/export.xlsx");
    saveDownload(download.blob, download.fileName);
    ledgerStatus.textContent = "The complete ledger workbook was downloaded.";
  } catch (error) {
    ledgerStatus.textContent = error.message;
  } finally {
    setBusy(exportLedgerButton, false);
  }
});

importLedgerButton.addEventListener("click", () => {
  resetLedgerImport();
  if (!ledgerImportDialog.open) ledgerImportDialog.showModal();
  ledgerImportFile.focus();
});
closeLedgerImportDialog.addEventListener("click", () => ledgerImportDialog.close());
ledgerImportDialog.addEventListener("close", () => resetLedgerImport());
ledgerImportFile.addEventListener("change", () => {
  state.ledgerImportFile = null;
  state.ledgerImportRows = [];
  state.ledgerImportResult = null;
  state.selectedLedgerImportRows.clear();
  updateLedgerImportSelectionState();
  ledgerImportPreview.hidden = true;
  ledgerImportStatus.textContent = "";
  ledgerImportStatus.classList.remove("is-success");
});
chooseAnotherLedgerImportButton.addEventListener("click", () => resetLedgerImport(true));

removeSelectedLedgerImportButton.addEventListener("click", () => {
  if (!state.selectedLedgerImportRows.size || !state.ledgerImportResult) return;
  state.ledgerImportRows = state.ledgerImportRows.filter(row => !state.selectedLedgerImportRows.has(Number(row.rowNumber)));
  state.selectedLedgerImportRows.clear();
  state.ledgerImportResult = { ...state.ledgerImportResult, rows: state.ledgerImportRows };
  renderLedgerImportResult(state.ledgerImportResult);
  ledgerImportStatus.textContent = state.ledgerImportRows.length
    ? "Selected entries were removed from this import. Review the remaining entries before importing."
    : "Every entry was removed. Choose another file or review the spreadsheet again.";
});

ledgerImportForm.addEventListener("submit", async event => {
  event.preventDefault();
  ledgerImportStatus.classList.remove("is-success");
  ledgerImportStatus.textContent = "Checking every populated ledger row…";
  setBusy(previewLedgerImportButton, true, "Reviewing…");
  try {
    const file = selectedLedgerImportFile();
    const { result } = await api("/ledger/imports/preview", { method: "POST", body: ledgerImportFormData(file) });
    state.ledgerImportFile = file;
    renderLedgerImportResult(result.preview);
    ledgerImportStatus.textContent = "Edit or remove entries as needed, then validate and import the reviewed rows.";
  } catch (error) {
    state.ledgerImportFile = null;
    ledgerImportPreview.hidden = true;
    ledgerImportStatus.textContent = error.message;
  } finally {
    setBusy(previewLedgerImportButton, false);
  }
});

commitLedgerImportButton.addEventListener("click", async () => {
  if (!state.ledgerImportFile) {
    ledgerImportStatus.textContent = "Review the spreadsheet again before importing it.";
    return;
  }
  ledgerImportStatus.classList.remove("is-success");
  ledgerImportStatus.textContent = "Importing new ledger entries…";
  setBusy(commitLedgerImportButton, true, "Importing…");
  try {
    const { result } = await api("/ledger/imports", { method: "POST", body: ledgerImportFormData(state.ledgerImportFile, true) });
    setBusy(commitLedgerImportButton, false);
    renderLedgerImportResult(result.import, true);
    ledgerImportStatus.classList.add("is-success");
    ledgerImportStatus.textContent = `Import complete: ${plural(result.import.imported, "new entry", "new entries")} added.`;
    await loadLedger();
  } catch (error) {
    ledgerImportStatus.textContent = error.message;
    setBusy(commitLedgerImportButton, false);
  }
});
peopleViewTab.addEventListener("click", () => switchView("people"));
requestsViewTab.addEventListener("click", () => switchView("requests"));
gridViewTab.addEventListener("click", () => switchView("grid"));
csmInboxViewTab.addEventListener("click", () => switchView("csm-inbox"));
ledgerViewTab.addEventListener("click", () => switchView("ledger"));
teamsViewTab.addEventListener("click", () => switchView("teams"));
ministriesViewTab.addEventListener("click", () => switchView("ministries"));
internshipToolkitViewTab.addEventListener("click", () => switchView("internship-toolkit"));
mobileWorkspaceSelect.addEventListener("change", () => switchView(mobileWorkspaceSelect.value));
document.querySelector(".admin-view-tabs").addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const views = ["people", "requests", "grid", "csm-inbox", "ledger", "teams", "ministries", "internship-toolkit"];
  const direction = event.key === "ArrowRight" ? 1 : -1;
  const nextIndex = (views.indexOf(state.view) + direction + views.length) % views.length;
  switchView(views[nextIndex], true);
});

addContactButton.addEventListener("click", () => {
  state.currentRecordId = "";
  detailEyebrow.textContent = "Master contact list";
  detailTitle.textContent = "Add contact";
  detailStatus.textContent = "";
  renderContactEditor();
  if (!submissionDialog.open) submissionDialog.showModal();
});

teamCreateForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = teamCreateForm.querySelector("button[type='submit']");
  const formData = new FormData(teamCreateForm);
  setBusy(submit, true, "Creating…");
  teamCreateStatus.textContent = "";
  try {
    const { result } = await api("/teams", {
      method: "POST",
      body: {
        name: String(formData.get("name") || ""),
        description: String(formData.get("description") || ""),
      },
    });
    teamCreateForm.reset();
    teamCreateStatus.textContent = `${result.team.name} was created.`;
    await loadTeams();
  } catch (error) {
    teamCreateStatus.textContent = error.message;
  } finally {
    setBusy(submit, false);
  }
});

ministryCreateForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = ministryCreateForm.querySelector("button[type='submit']");
  const formData = new FormData(ministryCreateForm);
  setBusy(submit, true, "Creating…");
  ministryCreateStatus.textContent = "";
  try {
    const { result } = await api("/ministries", {
      method: "POST",
      body: {
        name: String(formData.get("name") || ""),
        description: String(formData.get("description") || ""),
      },
    });
    ministryCreateForm.reset();
    ministryCreateStatus.textContent = "Ministry created. Add its details and contacts next.";
    await loadMinistries();
    await openMinistry(result.ministryId);
  } catch (error) {
    ministryCreateStatus.textContent = error.message;
  } finally {
    setBusy(submit, false);
  }
});

csmInboxFilter.addEventListener("change", loadCsmInbox);
approveAllCsmInboxButton.addEventListener("click", approveAllCsmInbox);
viewCsmDonorsButton.addEventListener("click", viewCsmDonors);

filterForm.addEventListener("submit", event => {
  event.preventDefault();
  state.page = 1;
  loadRecords();
});
document.querySelector("#reset-filters").addEventListener("click", () => {
  filterForm.reset();
  state.page = 1;
  loadRecords();
});
refreshPortalButton.addEventListener("click", event => {
  setBusy(event.currentTarget, true, "Updating...");
  reloadAdminPortal();
});
document.querySelector("#refresh-submissions").addEventListener("click", event => {
  setBusy(event.currentTarget, true, "Refreshing…");
  loadRecords().finally(() => setBusy(event.currentTarget, false));
});
previousPage.addEventListener("click", () => { if (state.page > 1) { state.page -= 1; loadRecords(); } });
nextPage.addEventListener("click", () => { if (state.page < state.pages) { state.page += 1; loadRecords(); } });

exportButton.addEventListener("click", async event => {
  const button = event.currentTarget;
  setBusy(button, true, "Preparing…");
  submissionsStatus.textContent = "";
  try {
    const params = filterQuery();
    params.delete("page");
    params.delete("pageSize");
    params.set("view", state.view === "requests" ? "requests" : "people");
    const columnIds = state.view === "people" && contactColumnFilters.active()
      ? new Set(contactColumnFilters.filter().map(person => String(person.id))) : null;
    const response = await fetch(`${API_BASE}/export.csv?${params}`, { cache: "no-store", credentials: "same-origin" });
    if (!response.ok) {
      if (response.status === 401) showLogin("Your session ended. Sign in again.");
      throw new Error("The export could not be prepared.");
    }
    const blob = columnIds ? new Blob([window.HSContactColumnFilters.filterCsv(await response.text(), columnIds)], { type: "text/csv;charset=utf-8" }) : await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const disposition = response.headers.get("content-disposition") || "";
    const filename = disposition.match(/filename="([^"]+)"/)?.[1] || "hope-sojourns-interest.csv";
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    submissionsStatus.textContent = "The filtered CSV export was downloaded.";
  } catch (error) {
    submissionsStatus.textContent = error.message;
  } finally {
    setBusy(button, false);
  }
});

document.querySelector("#close-submission-dialog").addEventListener("click", () => submissionDialog.close());

document.querySelector("#close-change-password-dialog").addEventListener("click", () => changePasswordDialog.close());

document.querySelector("#year").textContent = new Date().getFullYear();

window.addEventListener("pageshow", refreshAdminAfterResume);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refreshAdminAfterResume();
});

initializeAdminSidebar();

(async function startPortal() {
  try {
    if (await checkForAdminPortalUpdate()) return;
  } catch {
    /* The login remains usable if the version check is temporarily unavailable. */
  }
  let remembered = false;
  try { remembered = localStorage.getItem(ADMIN_REMEMBER_ME_PREFERENCE_KEY) === "true"; } catch {}
  if (consumeAdminNavigationIntent() || remembered) {
    try {
      const { result } = await api("/session");
      showDashboard(result);
      return;
    } catch {
      showLogin("Your session ended. Sign in again.");
      return;
    }
  }
  showLogin();
})();

function openAdminSettings() {
  const toggle = document.querySelector('#settings-guided-help');
  try { toggle.checked = localStorage.getItem('hope-sojourns-trip-guided-help') !== 'false'; } catch { toggle.checked = true; }
  document.querySelector('#settings-status').textContent = '';
  document.querySelector('#admin-settings-dialog').showModal();
}
document.querySelector('#open-admin-settings').addEventListener('click', event => { event.preventDefault(); openAdminSettings(); });
document.querySelector('#close-admin-settings').addEventListener('click', () => document.querySelector('#admin-settings-dialog').close());
document.querySelector('#settings-guided-help').addEventListener('change', event => {
  try {
    localStorage.setItem('hope-sojourns-trip-guided-help', String(event.target.checked));
    document.querySelector('#settings-status').textContent = 'Saved. Applies when you next open or refresh the trip workspace.';
  } catch { document.querySelector('#settings-status').textContent = 'Your browser could not save this preference. Use Guided help in the trip workspace.'; }
});
for (const [button, target] of [['settings-password','open-change-password'],['settings-signout','admin-signout']]) {
  document.getElementById(button).addEventListener('click', () => {
    document.querySelector('#admin-settings-dialog').close();
    document.getElementById(target).click();
  });
}

window.addEventListener("hashchange",()=>{if(!document.body.classList.contains("admin-authenticated"))return;if(location.hash==="#settings")openAdminSettings();else switchView(requestedAdminView());window.HSMmtNav?.selection();});

document.addEventListener('click',event=>{if(!event.target.closest('.mmt-nav a[href="/admin/#settings"]'))return;event.preventDefault();window.history.replaceState(null,'','#settings');openAdminSettings();window.HSMmtNav?.selection();});
