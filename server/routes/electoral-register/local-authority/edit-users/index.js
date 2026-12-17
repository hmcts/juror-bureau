(() => {
  'use strict';

  const controller = require('./edit-users.controller');
  const auth = require('../../../../components/auth');
  const { isBureauManager } = require('../../../../components/auth/user-type');

  module.exports = function (app) {
    app.get(
      '/electoral-register/local-authority/:laCode/edit-users',
      'electoral-register.local-authority.edit-users.get',
      auth.verify,
      isBureauManager,
      controller.getEditUsers(app),
    );

    app.post(
      '/electoral-register/local-authority/:laCode/edit-users',
      'electoral-register.local-authority.edit-users.post',
      auth.verify,
      isBureauManager,
      controller.postEditUsers(app),
    );

    app.post(
      '/electoral-register/local-authority/:laCode/edit-users/add-email',
      'electoral-register.local-authority.edit-users.add-email.post',
      auth.verify,
      isBureauManager,
      controller.postAddEmail(app),
    );

    app.post(
      '/electoral-register/local-authority/:laCode/edit-users/change',
      'electoral-register.local-authority.change-users.post',
      auth.verify,
      isBureauManager,
      controller.postChangeUsers(app),
    );

    app.get(
      '/electoral-register/local-authority/:laCode/add-users',
      'electoral-register.local-authority.confirm-user-edits.get',
      auth.verify,
      isBureauManager,
      controller.getConfirmUserEdits(app),
    );

    app.post(
      '/electoral-register/local-authority/:laCode/add-users',
      'electoral-register.local-authority.confirm-user-edits.post',
      auth.verify,
      isBureauManager,
      controller.postConfirmUserEdits(app),
    );

    app.post(
      '/electoral-register/local-authority/:laCode/resend-invitation/confirm',
      'electoral-register.local-authority.resend-invitation.get',
      auth.verify,
      isBureauManager,
      controller.getResendInivitationEmail(app),
    );

    app.post(
      '/electoral-register/local-authority/:laCode/resend-invitation',
      'electoral-register.local-authority.resend-invitation.post',
      auth.verify,
      isBureauManager,
      controller.postResendInivitationEmail(app),
    );
  };

})();
