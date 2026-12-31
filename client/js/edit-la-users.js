(() => {
  'use strict';

  const addLaUserForm = document.getElementById('addLaUserForm');
  const submitLaUsersForm = document.getElementById('submitLaUsersForm');
  const laUserSummaryList = document.getElementById('laUserSummaryList');
  const successBanner = document.getElementById('editUsersSuccessBanner');
  const removedEmailSuccessBanner = document.getElementById('removedEmailSuccessBanner');

  if (!addLaUserForm || !submitLaUsersForm || !laUserSummaryList
    || !successBanner || !removedEmailSuccessBanner) {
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

    showRemovedEmailBanner(email);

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

  function showRemovedEmailBanner (email) {
    const banner = removedEmailSuccessBanner.content.cloneNode(true);
    const emailText = banner.querySelector('[data-removed-email]');
    const alert = banner.querySelector('.moj-alert');
    const dismissButton = banner.querySelector('.moj-alert__dismiss');

    emailText.textContent = email;
    dismissButton.hidden = false;
    dismissButton.addEventListener('click', () => alert.remove());
    successBanner.replaceChildren(banner);
  }

})();
