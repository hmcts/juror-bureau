(() => {
  'use strict';

  const addLaUserForm = document.getElementById('addLaUserForm');
  const submitLaUsersForm = document.getElementById('submitLaUsersForm');
  const laUserSummaryList = document.getElementById('laUserSummaryList');
  const laUserClientError = document.getElementById('laUserClientError');

  if (!addLaUserForm || !submitLaUsersForm || !laUserSummaryList || !laUserClientError) {
    return;
  }

  const emailInput = addLaUserForm.querySelector('input[name="email"]');

  if (!emailInput) {
    return;
  }

  const emailFormGroup = emailInput.closest('.govuk-form-group');
  const emailDescribedBy = emailInput.getAttribute('aria-describedby') || '';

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

  addLaUserForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const email = emailInput.value.trim().toLowerCase();

    clearError();
    emailInput.value = email;

    if (!email) {
      showError('Enter an email address');
      return;
    }

    if (!emailInput.validity.valid || email.length > 254) {
      showError('Enter an email address in the correct format, like name@example.gov.uk');
      return;
    }

    const emailAlreadyListed = Array.from(document.querySelectorAll('[data-la-user-email]'))
      .some((element) => element.textContent.trim().toLowerCase() === email);

    if (emailAlreadyListed) {
      showError('This email address is already on the list');
      return;
    }

    const hiddenInput = document.createElement('input');
    hiddenInput.type = 'hidden';
    hiddenInput.name = 'addEmails';
    hiddenInput.value = email;

    const summaryRow = createSummaryRow(email, hiddenInput);

    submitLaUsersForm.append(hiddenInput);
    laUserSummaryList.append(summaryRow);

    emailInput.value = '';
    emailInput.focus();
  });

  function createSummaryRow (email, hiddenInput) {
    const row = document.createElement('div');
    row.className = 'govuk-summary-list__row';

    const value = document.createElement('dd');
    value.className = 'govuk-summary-list__value';

    const emailText = document.createElement('span');
    emailText.className = 'govuk-body govuk-!-font-weight-bold';
    emailText.dataset.laUserEmail = '';
    emailText.textContent = email;

    const status = document.createElement('span');
    status.className = 'govuk-caption-m';
    status.textContent = 'New · invitation will be sent';

    value.append(emailText, status);

    const actions = document.createElement('dd');
    actions.className = 'govuk-summary-list__actions';

    const removeButton = document.createElement('a');
    removeButton.className = 'govuk-link govuk-link--no-visited-state';
    removeButton.href = '#';
    removeButton.append('Remove');

    const visuallyHiddenText = document.createElement('span');
    visuallyHiddenText.className = 'govuk-visually-hidden';
    visuallyHiddenText.textContent = ` ${email}`;
    removeButton.append(visuallyHiddenText);

    removeButton.addEventListener('click', () => {
      hiddenInput.remove();
      row.remove();
      emailInput.focus();
    });

    actions.append(removeButton);
    row.append(value, actions);

    return row;
  }

  function clearError () {
    laUserClientError.replaceChildren();

    const fieldError = document.getElementById('email-error');

    if (fieldError) {
      fieldError.remove();
    }

    if (emailFormGroup) {
      emailFormGroup.classList.remove('govuk-form-group--error');
    }

    emailInput.classList.remove('govuk-input--error');
    emailInput.setAttribute('aria-describedby', emailDescribedBy);
  }

  function showError (message) {
    addFieldError(message);

    const summary = document.createElement('div');
    summary.className = 'govuk-error-summary';
    summary.setAttribute('aria-labelledby', 'la-user-error-summary-title');
    summary.setAttribute('role', 'alert');
    summary.setAttribute('tabindex', '-1');
    summary.dataset.module = 'govuk-error-summary';

    const title = document.createElement('h2');
    title.className = 'govuk-error-summary__title';
    title.id = 'la-user-error-summary-title';
    title.textContent = 'There is a problem';

    const body = document.createElement('div');
    body.className = 'govuk-error-summary__body';

    const list = document.createElement('ul');
    list.className = 'govuk-list govuk-error-summary__list';

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#email';
    link.textContent = message;

    item.append(link);
    list.append(item);
    body.append(list);
    summary.append(title, body);
    laUserClientError.append(summary);
    summary.focus();
  }

  function addFieldError (message) {
    const error = document.createElement('p');
    error.className = 'govuk-error-message';
    error.id = 'email-error';

    const visuallyHiddenText = document.createElement('span');
    visuallyHiddenText.className = 'govuk-visually-hidden';
    visuallyHiddenText.textContent = 'Error:';

    error.append(visuallyHiddenText, ` ${message}`);

    if (emailFormGroup) {
      emailFormGroup.classList.add('govuk-form-group--error');
    }

    emailInput.classList.add('govuk-input--error');
    emailInput.setAttribute('aria-describedby', `${emailDescribedBy} email-error`.trim());
    emailInput.before(error);
  }
})();
