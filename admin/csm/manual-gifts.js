(function (global) {
  'use strict';
  global.initializeManualGifts = function ({ api, refresh, toast, readOnly }) {
    const byId = id => document.getElementById(id), dialog = byId('manual-gift-dialog'), form = byId('manual-gift-form');
    let step = 1, id, contacts = [], selectedContact = '', saved = false, busy = false, searchVersion = 0;
    const personal = () => form.elements.method.value.startsWith('Personal ');
    const message = value => { byId('manual-gift-message').textContent = value; };
    function showStep(number) {
      step = number;
      form.querySelectorAll('[data-gift-step]').forEach(fieldset => { fieldset.hidden = Number(fieldset.dataset.giftStep) !== step; fieldset.disabled = fieldset.hidden || saved; });
      byId('manual-gift-progress').textContent = `Step ${step} of 3: ${['Who gave?', 'What was received?', 'Review and submit'][step - 1]}`;
      byId('manual-gift-back').hidden = step === 1 || saved;
      byId('manual-gift-next').hidden = step === 3;
      byId('manual-gift-submit').hidden = step !== 3;
      if (step === 3) {
        byId('manual-gift-review').textContent = `${form.elements.firstName.value} ${form.elements.lastName.value} · ${form.elements.email.value || 'No email'} · $${Number(form.elements.amount.value).toFixed(2)} · ${form.elements.giftDate.value} · ${form.elements.method.value} · ${form.elements.designation.value} · Reference: ${form.elements.reference.value || 'None'} · ${form.elements.note.value}`;
        byId('manual-gift-received-label').hidden = personal();
        form.elements.directReceived.required = !personal();
        byId('manual-gift-submit').textContent = personal() ? 'Save gift for settlement' : 'Save and submit for review';
        byId('manual-gift-submit-help').textContent = personal() ? 'Save the original gift, then record its settlement in Gift details. The gift can be sent for approval once fully reconciled.' : 'Submit sends the gift record to the same Hope Sojourns approval inbox as PayPal. It does not move money.';
      }
      const target = form.querySelector(`[data-gift-step="${step}"] input`);
      target?.focus();
    }
    function validateStep() {
      for (const input of form.querySelectorAll(`[data-gift-step="${step}"] input, [data-gift-step="${step}"] select, [data-gift-step="${step}"] textarea`)) if (!input.reportValidity()) return false;
      if (step === 2 && personal() && !selectedContact) { message('Choose an existing Hope Sojourns donor in step 1 for a personally held gift. New donors can be submitted here for check, cash, or bank gifts.'); return false; }
      return true;
    }
    byId('add-gift-button').addEventListener('click', () => {
      if (readOnly()) return;
      form.reset(); contacts = []; selectedContact = ''; saved = false; id = crypto.randomUUID(); searchVersion++;
      byId('manual-donor-matches').replaceChildren(new Option('Enter donor details below', ''));
      form.elements.giftDate.value = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      byId('manual-gift-holder').hidden = true; form.elements.reference.required = true; message(''); dialog.showModal(); showStep(1);
    });
    byId('manual-gift-close').addEventListener('click', () => { if (!busy) dialog.close(); });
    dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
    byId('manual-gift-next').addEventListener('click', () => { message(''); if (validateStep()) showStep(step + 1); });
    byId('manual-gift-back').addEventListener('click', () => { message(''); showStep(step - 1); });
    form.elements.method.addEventListener('change', () => { byId('manual-gift-holder').hidden = !personal(); form.elements.receivedBy.required = personal(); form.elements.reference.required = !personal() && form.elements.method.value !== 'Cash'; });
    for (const name of ['firstName', 'lastName', 'email']) form.elements[name].addEventListener('input', () => { selectedContact = ''; byId('manual-donor-matches').value = ''; });
    byId('manual-donor-search-button').addEventListener('click', async () => {
      const query = byId('manual-donor-search').value.trim(), version = ++searchVersion;
      if (query.length < 2) { message('Enter at least two characters to search.'); return; }
      message('Searching donors…');
      try {
        const result = await api('/personal-gifts/contacts?field=' + (query.includes('@') ? 'email' : 'name') + '&q=' + encodeURIComponent(query));
        if (version !== searchVersion) return;
        contacts = result.contacts;
        byId('manual-donor-matches').replaceChildren(new Option('Enter donor details below', ''), ...contacts.map(contact => new Option(`${contact.first_name} ${contact.last_name} · ${contact.email || 'No email'}`, contact.id)));
        selectedContact = ''; message(contacts.length ? 'Review the matches before choosing a donor.' : 'No matches. Enter the donor details below; new donors are reviewed in Hope Sojourns.');
      } catch (error) { if (version === searchVersion) message(error.message + ' You can enter donor details below for a direct CSM gift.'); }
    });
    byId('manual-donor-matches').addEventListener('change', event => {
      selectedContact = event.target.value;
      const contact = contacts.find(contact => contact.id === selectedContact);
      if (contact) { form.elements.firstName.value = contact.first_name; form.elements.lastName.value = contact.last_name; form.elements.email.value = contact.email || ''; }
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (step !== 3) { if (validateStep()) showStep(step + 1); return; }
      if (busy || readOnly() || !validateStep()) return;
      busy = true; byId('manual-gift-submit').disabled = true; byId('manual-gift-close').disabled = true; byId('manual-gift-back').disabled = true;
      message(saved ? 'Retrying delivery of the saved gift…' : 'Saving gift…');
      try {
        if (!saved) {
          const fields = Object.fromEntries(new FormData(form));
          // Earlier steps are disabled to keep native validation scoped to the visible step.
          for (const input of form.querySelectorAll('[data-gift-step] input, [data-gift-step] select, [data-gift-step] textarea')) if (input.name && input.type !== 'checkbox') fields[input.name] = input.value;
          const body = { ...fields, id, donorId: selectedContact, amountCents: Math.round(Number(form.elements.amount.value) * 100), ministryGiftConfirmed: form.elements.ministryGiftConfirmed.checked, confirmUniqueSource: form.elements.confirmUniqueSource.checked, directReceived: form.elements.directReceived.checked };
          await api(personal() ? '/personal-gifts' : '/personal-gifts/manual', { method: 'POST', body });
          saved = true;
        }
        if (!personal()) await api('/personal-gifts/manual/' + id + '/send', { method: 'POST', body: { confirmUniqueSource: true } });
        dialog.close(); await refresh(); toast(personal() ? 'Gift saved. Open Gift details to record settlement, then send for approval.' : 'Gift saved and submitted to Hope Sojourns for donor matching and approval.', 9000);
      } catch (error) {
        if (saved) { form.querySelectorAll('fieldset').forEach(fieldset => { fieldset.disabled = true; }); byId('manual-gift-back').hidden = true; byId('manual-gift-submit').textContent = 'Retry submission'; }
        message((saved ? 'Your gift is saved. ' : '') + error.message);
        if (saved) { try { await refresh(); } catch { /* Preserve the delivery error and safe retry. */ } }
      } finally { busy = false; byId('manual-gift-submit').disabled = false; byId('manual-gift-close').disabled = false; byId('manual-gift-back').disabled = false; }
    });
  };
})(window);
