(() => {
  'use strict';

  const addLaUserForm = document.getElementById('addLaUserForm');
  const submitLaUsersForm = document.getElementById('submitLaUsersForm');
  const laUserSummaryList = document.getElementById('laUserSummaryList');

  if (!addLaUserForm || !submitLaUsersForm || !laUserSummaryList) {
    return;
  }

  const emailInput = addLaUserForm.querySelector('input[name="email"]');

  if (!emailInput) {
    return;
  }

  laUserSummaryList.addEventListener('click', (event) => {
    const removeLink = event.target.closest('[data-remove-la-user], [data-remove-added-la-user]');

    if (!removeLink) {
      return;
    }

    event.preventDefault();

    const summaryRow = removeLink.closest('.govuk-summary-list__row');
    const email = summaryRow.querySelector('[data-la-user-email]').textContent.trim();

    if (removeLink.hasAttribute('data-remove-added-la-user')) {
      const addedEmailInput = Array.from(submitLaUsersForm.querySelectorAll('input[name="addEmails"]'))
        .find((input) => input.value === email);

      if (addedEmailInput) {
        addedEmailInput.remove();
      }

      summaryRow.remove();
      emailInput.focus();
      return;
    }

    const hiddenInput = document.createElement('input');

    hiddenInput.type = 'hidden';
    hiddenInput.name = 'removeEmails';
    hiddenInput.value = email;

    submitLaUsersForm.append(hiddenInput);
    summaryRow.remove();
    emailInput.focus();
  });

})();
