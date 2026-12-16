(() => {
  'use strict';

  const _ = require('lodash');
  const { validate } = require('validate.js');
  const { makeManualError } = require('../../../../lib/mod-utils');
  const validator = require('../../../../config/validation/electoral-register');
  const {
    localAuthorityInfoDAO,
    editLaUsersDAO,
    resendLaUserInvite,
  } = require('../../../../objects/electoral-register');

  module.exports.getEditUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    const tmpErrors = _.clone(req.session.errors);
    const tmpBody = _.clone(req.session.formFields);
    const bannerMessage = req.session.bannerMessage;
    const pendingEdits = _.clone(req.session[`editLaEmailAddresses-${laCode}`]) || {};
    delete req.session.errors;
    delete req.session.formFields;
    delete req.session.bannerMessage;
    delete req.session[`editLaEmailAddresses-${laCode}`];

    const localAuthorityInfo = await getLocalAuthorityInfo(app, req, laCode);
    const addEmails = pendingEdits.addEmails || [];
    const removeEmails = pendingEdits.removeEmails || [];

    if (localAuthorityInfo) {
      localAuthorityInfo.users = localAuthorityInfo.users
        .filter((user) => !removeEmails.includes(user.email))
        .concat(addEmails.map((email) => ({
          email,
          status: 'NEW',
          isPendingAddition: true,
        })));
    }

    return res.render('electoral-register/edit-users.njk', {
      localAuthorityInfo,
      addEmails,
      removeEmails,
      bannerMessage,
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.get', { laCode }),
      tmpBody,
      addEmailUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.add-email.post', {
        laCode,
      }),
      postUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.post', { laCode }),
      resendInvitationUrl: app.namedRoutes.build(
        'electoral-register.local-authority.resend-invitation.get',
        { laCode },
      ),
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postAddEmail = (app) => async (req, res) => {
    const { laCode } = req.params;
    const email = String(req.body.email || '').trim().toLowerCase();
    const addEmails = [].concat(req.body.addEmails || []);
    const removeEmails = [].concat(req.body.removeEmails || []);

    req.session[`editLaEmailAddresses-${laCode}`] = { addEmails, removeEmails };

    const validatorResult = validate({ email }, validator.addLocalAuthorityUser());

    if (validatorResult) {
      req.session.errors = validatorResult;
      req.session.formFields = { email };

      return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
    }

    const localAuthorityInfo = await getLocalAuthorityInfo(app, req, laCode);
    const existingUser = localAuthorityInfo?.users.find(
      (user) => user.email.toLowerCase() === email,
    );
    const pendingAddition = addEmails.some((item) => item.toLowerCase() === email);

    if (pendingAddition || (existingUser && !removeEmails.includes(existingUser.email))) {
      req.session.errors = makeManualError('email', 'This email address is already on the list');
      req.session.formFields = { email };

      return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
    }

    if (existingUser) {
      req.session[`editLaEmailAddresses-${laCode}`].removeEmails = removeEmails.filter((item) => item !== existingUser.email);
    } else {
      req.session[`editLaEmailAddresses-${laCode}`].addEmails.push(email);
    }

    req.session.bannerMessage = `<span class="govuk-body govuk-!-font-weight-bold">Email address added</span>`
      + `<br>${email} has been added to the list. Save your changes to send the sign-up invitation.`;

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
  };

  module.exports.postEditUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    const addEmails = [].concat(req.body.addEmails || []);
    const removeEmails = [].concat(req.body.removeEmails || []);

    if (!addEmails.length && !removeEmails.length) {
      req.session.bannerMessage = 'No changes were made to portal access.';
      return res.redirect(app.namedRoutes.build('electoral-register.local-authority.get', { laCode }));
    }

    req.session[`editLaEmailAddresses-${laCode}`] = {
      addEmails,
      removeEmails,
    };

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.confirm-user-edits.get', { laCode }));
  };

  module.exports.postChangeUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    req.session[`editLaEmailAddresses-${laCode}`] = {
      addEmails: [].concat(req.body.addEmails || []),
      removeEmails: [].concat(req.body.removeEmails || []),
    };

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
  };

  module.exports.getConfirmUserEdits = (app) => async (req, res) => {
    const { laCode } = req.params;

    const tmpErrors = _.clone(req.session.errors);
    delete req.session.errors;

    const emails = _.clone(req.session[`editLaEmailAddresses-${laCode}`]) || {};
    delete req.session[`editLaEmailAddresses-${laCode}`];

    const localAuthorityInfo = await getLocalAuthorityInfo(app, req, laCode);

    return res.render('electoral-register/edit-users-confirm.njk', {
      localAuthorityInfo,
      postUrl: app.namedRoutes.build('electoral-register.local-authority.confirm-user-edits.post', { laCode }),
      changeUrl: app.namedRoutes.build('electoral-register.local-authority.change-users.post', { laCode }),
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.get', { laCode }),
      addEmails: emails.addEmails || [],
      removeEmails: emails.removeEmails || [],
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postConfirmUserEdits = (app) => async (req, res) => {
    const { laCode } = req.params;

    const addEmails = [].concat(req.body.addEmails || []);
    const removeEmails = [].concat(req.body.removeEmails || []);

    const addEmailsStatus = {
      success: [],
      failed: [],
    };

    if (addEmails.length) {
      let addEmailsResponse;

      try {
        addEmailsResponse = await editLaUsersDAO.post(req, laCode, { emails: addEmails });
        app.logger.info('Added local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: addEmails,
        });
      } catch (err) {
        app.logger.crit('Error adding local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: addEmails,
          error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
        });
      }

      if (addEmailsResponse && addEmailsResponse.length) {
        addEmailsStatus.success = addEmailsResponse
          .filter((item) => item.status === 201)
          .map((item) => item.email);
        addEmailsStatus.failed = addEmailsResponse.filter((item) => item.status !== 201);
      }
    }

    const removeEmailsStatus = {
      success: [],
      failed: [],
    };

    if (removeEmails.length) {
      let removeEmailsResponse;

      try {
        removeEmailsResponse = await editLaUsersDAO.delete(req, laCode, { emails: removeEmails });
        app.logger.info('Removed local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: removeEmails,
        });
      } catch (err) {
        app.logger.crit('Error removing local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: removeEmails,
          error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
        });
      }

      if (removeEmailsResponse && removeEmailsResponse.length) {
        removeEmailsStatus.success = removeEmailsResponse
          .filter((item) => item.status === 204)
          .map((item) => item.email);
        removeEmailsStatus.failed = removeEmailsResponse.filter((item) => item.status !== 204);
      }
    }

    const addedCount = addEmailsStatus.success.length;
    const addFailedCount = addEmailsStatus.failed.length;
    const removedCount = removeEmailsStatus.success.length;
    const removeFailedCount = removeEmailsStatus.failed.length;

    if (addedCount || removedCount) {
      req.session.bannerMessage = 'Portal access updated.';

      if (addedCount) {
        req.session.bannerMessage += ` ${addedCount} sign-up invitation${addedCount > 1 ? 's' : ''} sent.`;
      }

      if (removedCount) {
        req.session.bannerMessage += ` ${removedCount} user${removedCount > 1 ? 's' : ''} removed.`;
      }
    }

    if (addFailedCount) {
      req.session.errors = makeManualError(
        'users',
        ` ${addFailedCount} sign-up invitation${addFailedCount > 1 ? 's' : ''} failed to be sent.`,
      );
    }

    if (removeFailedCount) {
      req.session.errors = makeManualError(
        'users',
        ` ${removeFailedCount} user${removeFailedCount > 1 ? 's' : ''} failed to be removed.`,
      );
    }

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.get', { laCode }));
  };

  module.exports.getResendInivitationEmail = (app) => async (req, res) => {
    const { laCode } = req.params;
    const { email } = req.body;
    const localAuthorityInfo = await getLocalAuthorityInfo(app, req, laCode);
    const user = localAuthorityInfo?.users.find((item) => item.email === email);

    if (!user || user.status !== 'PENDING_ACCEPTANCE') {
      req.session.errors = makeManualError('users', 'Select a user with an outstanding invitation.');

      return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
    }


    return res.render('electoral-register/resend-invitation.njk', {
      localAuthorityInfo,
      email,
      postUrl: app.namedRoutes.build('electoral-register.local-authority.resend-invitation.post', { laCode }),
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }),
    });
  };

  module.exports.postResendInivitationEmail = (app) => async (req, res) => {
    const { laCode } = req.params;
    const { email } = req.body;

    try {
      await resendLaUserInvite.post(req, laCode, { email });
    } catch (err) {
      app.logger.crit('Error resending sign-up invitation', {
        laCode,
        email,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
      req.session.errors = makeManualError('users', 'Failed to resend sign-up invitation.');
      return res.redirect(app.namedRoutes.build('electoral-register.local-authority.get', { laCode }));
    }

    req.session.bannerMessage = `Sign-up invitation resent to ${email}.`;
    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.get', { laCode }));
  };

  async function getLocalAuthorityInfo (app, req, laCode) {
    try {
      const localAuthorityInfo = await localAuthorityInfoDAO.get(req, laCode);

      app.logger.info('Fetched local authority information for editing users', {
        auth: req.session.authentication,
        laCode,
      });

      return localAuthorityInfo;
    } catch (err) {
      app.logger.crit('Error fetching local authority information for editing users', {
        auth: req.session.authentication,
        laCode,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
    }
  }

})();
