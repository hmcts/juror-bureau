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
      'electoral-register.local-authority.add-users.get',
      auth.verify,
      isBureauManager,
      controller.getAddUsers(app)
    );

    app.post(
      '/electoral-register/local-authority/:laCode/add-users',
      'electoral-register.local-authority.add-users.post',
      auth.verify,
      isBureauManager,
      controller.postAddUsers(app)
    )

    app.post(
      '/electoral-register/local-authority/:laCode/remove-user-link',
      'electoral-register.local-authority.remove-user-link.post',
      auth.verify,
      isBureauManager,
      controller.postRemoveUserLink(app)
    );

    app.get(
      '/electoral-register/local-authority/:laCode/remove-user',
      'electoral-register.local-authority.remove-user.get',
      auth.verify,
      isBureauManager,
      controller.getRemoveUser(app)
    );

    app.post(
      '/electoral-register/local-authority/:laCode/remove-user',
      'electoral-register.local-authority.remove-user.post',
      auth.verify,
      isBureauManager,
      controller.postRemoveUser(app)
    );
  };

})();
