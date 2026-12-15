(() => {
  'use strict';

  const _ = require('lodash');
  const { validate } = require('validate.js');
  const { localAuthorityInfoDAO, editLaUsersDAO, resendLaUserInvite } = require('../../../../objects/electoral-register');
  const validator = require('../../../../config/validation/electoral-register');

  module.exports.getEditUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    delete req.session.removeLaEmailAddress;

    const tmpErrors = _.clone(req.session.errors);
    const tmpBody = _.clone(req.session.formFields);
    delete req.session.errors;
    delete req.session.formFields;

    let localAuthorityInfo;
    try {
      localAuthorityInfo = await localAuthorityInfoDAO.get(req, laCode);
      app.logger.info('Fetched local authority information for editing users', {
        auth: req.session.authentication,
        laCode
      })
    } catch (err) {
      app.logger.crit('Error fetching local authority information for editing users', {
        auth: req.session.authentication,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
    }

    return res.render('electoral-register/edit-users.njk', {
      localAuthorityInfo,
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.get', { laCode }),
      tmpBody,
      postUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.post', { laCode }),
      removeEmailUrl: app.namedRoutes.build('electoral-register.local-authority.remove-user-link.post', { laCode }),
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postEditUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    if (!Array.isArray(req.body.emails)) {
      req.body.emails = [req.body.emails];
    }

    console.log('Adding local authority users', { laCode, emails: req.body.emails });

    req.session[`addLaEmailAddresses-${laCode}`] = req.body.emails;

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.add-users.get', { laCode }));
  };

  module.exports.getAddUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    const tmpErrors = _.clone(req.session.errors);
    delete req.session.errors;

    const emails = _.clone(req.session[`addLaEmailAddresses-${laCode}`]);
    delete req.session[`addLaEmailAddresses-${laCode}`];

    let localAuthorityInfo;
    try {
      localAuthorityInfo = await localAuthorityInfoDAO.get(req, laCode);
      app.logger.info('Fetched local authority information for editing users', {
        auth: req.session.authentication,
        laCode
      })
    } catch (err) {
      app.logger.crit('Error fetching local authority information for editing users', {
        auth: req.session.authentication,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
    }

    return res.render('electoral-register/add-users.njk', {
      localAuthorityInfo,
      postUrl: app.namedRoutes.build('electoral-register.local-authority.add-users.post', { laCode }),
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }),
      emails,
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postAddUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    if (!Array.isArray(req.body.emails)) {
      req.body.emails = [req.body.emails];
    }

    const { emails } = req.body;

    console.log('Adding local authority user', { laCode, emails });

    try {
      await editLaUsersDAO.post(req, laCode, { emails });
      app.logger.info('Added local authority users', {
        auth: req.session.authentication,
        laCode,
        emails
      });
    } catch (err) {
      app.logger.crit('Error adding local authority users', {
        auth: req.session.authentication,
        laCode,
        emails,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
    }

    req.session.bannerMessage = `Portal access updated. ${emails.length} sign-up invitation${emails.length > 1 ? 's' : ''} sent.`

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
  };

  module.exports.postRemoveUserLink = (app) => async (req, res) => {
    const { laCode } = req.params;
    const { email } = req.body;

    req.session.removeLaEmailAddress = email;

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.remove-user.get', { laCode }));
  };

  module.exports.getRemoveUser = (app) => async (req, res) => {
    const { laCode } = req.params;

    const tmpErrors = _.clone(req.session.errors);
    delete req.session.errors;

    const email = _.clone(req.session.removeLaEmailAddress);
    delete req.session.removeLaEmailAddress;

    let localAuthorityInfo;
    try {
      localAuthorityInfo = await localAuthorityInfoDAO.get(req, laCode);
      app.logger.info('Fetched local authority information for editing users', {
        auth: req.session.authentication,
        laCode
      })
    } catch (err) {
      app.logger.crit('Error fetching local authority information for editing users', {
        auth: req.session.authentication,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
    }

    return res.render('electoral-register/remove-user.njk', {
      localAuthorityInfo,
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }),
      email,
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postRemoveUser = (app) => async (req, res) => {
    const { laCode } = req.params;
    const { email } = req.body;

    try {
      await editLaUsersDAO.delete(req, laCode, { email });
      app.logger.info('Removed local authority user', {
        auth: req.session.authentication,
        laCode,
        email
      });
    } catch (err) {
      app.logger.crit('Error removing local authority user', {
        auth: req.session.authentication,
        body: { email },
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });

      return res.render('_errors/generic', { err });
    }

    delete req.session.removeLaEmailAddress;

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
  };

})();
