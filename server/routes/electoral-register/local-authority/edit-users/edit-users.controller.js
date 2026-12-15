(() => {
  'use strict';

  const _ = require('lodash');
  const { validate } = require('validate.js');
  const { localAuthorityInfoDAO, editLaUsersDAO, resendLaUserInvite } = require('../../../../objects/electoral-register');
  const validator = require('../../../../config/validation/electoral-register');

  module.exports.getEditUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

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
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postEditUsers = (app) => async (req, res) => {
    const { laCode } = req.params;

    if (req.body.addEmails && !Array.isArray(req.body.addEmails)) {
      req.body.addEmails = [req.body.addEmails];
    }
    if (req.body.removeEmails && !Array.isArray(req.body.removeEmails)) {
      req.body.removeEmails = [req.body.removeEmails];
    }

    console.log('Editing local authority users', { laCode, addEmails: req.body.addEmails, removeEmails: req.body.removeEmails });

    req.session[`editLaEmailAddresses-${laCode}`] = {
      addEmails: req.body.addEmails,
      removeEmails: req.body.removeEmails
    };

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.confirm-user-edits.get', { laCode }));
  };

  module.exports.getConfirmUserEdits = (app) => async (req, res) => {
    const { laCode } = req.params;

    const tmpErrors = _.clone(req.session.errors);
    delete req.session.errors;

    const emails = _.clone(req.session[`editLaEmailAddresses-${laCode}`]);
    delete req.session[`editLaEmailAddresses-${laCode}`];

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

    return res.render('electoral-register/edit-users-confirm.njk', {
      localAuthorityInfo,
      postUrl: app.namedRoutes.build('electoral-register.local-authority.confirm-user-edits.post', { laCode }),
      cancelUrl: app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }),
      addEmails: emails.addEmails,
      removeEmails: emails.removeEmails,
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postConfirmUserEdits = (app) => async (req, res) => {
    const { laCode } = req.params;

    if (req.body.addEmails && !Array.isArray(req.body.addEmails)) {
      req.body.addEmails = [req.body.addEmails];
    }
    if (req.body.removeEmails && !Array.isArray(req.body.removeEmails)) {
      req.body.removeEmails = [req.body.removeEmails];
    }

    const { addEmails, removeEmails } = req.body;

    console.log('Adding local authority user', { laCode, addEmails, removeEmails });

    if (addEmails && addEmails.length) {
      try {
        await editLaUsersDAO.post(req, laCode, { emails: addEmails });
        app.logger.info('Added local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: addEmails
        });
      } catch (err) {
        app.logger.crit('Error adding local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: addEmails,
          error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
        });
      }
    }
    if (removeEmails && removeEmails.length) {
      try {
        await editLaUsersDAO.delete(req, laCode, { emails: removeEmails });
        app.logger.info('Removed local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: removeEmails
        });
      } catch (err) {
        app.logger.crit('Error removing local authority users', {
          auth: req.session.authentication,
          laCode,
          emails: removeEmails,
          error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
        });
      }
    }

    req.session.bannerMessage = 'Portal access updated.'
    if (addEmails && addEmails.length) {
      req.session.bannerMessage += ` ${addEmails.length} sign-up invitation${addEmails.length > 1 ? 's' : ''} sent.`
    }
    if (removeEmails && removeEmails.length) {
      req.session.bannerMessage += ` ${removeEmails.length} user${removeEmails.length > 1 ? 's' : ''} removed.`
    }

    return res.redirect(app.namedRoutes.build('electoral-register.local-authority.edit-users.get', { laCode }));
  };

})();
