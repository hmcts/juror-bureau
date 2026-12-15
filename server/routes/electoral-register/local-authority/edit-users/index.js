(() => {
  'use strict';

  const controller = require('./edit-users.controller');
  const auth = require('../../../../components/auth');
  const { isBureauManager } = require('../../../../components/auth/user-type');

  module.exports = function(app) {
    app.get(
      '/electoral-register/local-authority/:laCode/edit-users',
      'electoral-register.local-authority.edit-users.get',
      auth.verify,
      isBureauManager,
      controller.getEditUsers(app)
    );

    app.post(
      '/electoral-register/local-authority/:laCode/edit-users',
      'electoral-register.local-authority.edit-users.post',
      auth.verify,
      isBureauManager,
      controller.postEditUsers(app)
    );

    app.get(
      '/electoral-register/local-authority/:laCode/add-users',
      'electoral-register.local-authority.confirm-user-edits.get',
      auth.verify,
      isBureauManager,
      controller.getConfirmUserEdits(app)
    );

    app.post(
      '/electoral-register/local-authority/:laCode/add-users',
      'electoral-register.local-authority.confirm-user-edits.post',
      auth.verify,
      isBureauManager,
      controller.postConfirmUserEdits(app)
    )
  };

})();
