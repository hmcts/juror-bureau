(function() {
  'use strict';

  const _ = require('lodash')
  const { replaceAllObjKeys } = require('../lib/mod-utils');
  const { DAO } = require('./dataAccessObject');
  const { basicDataTransform } = require('../lib/utils');

  module.exports.erLocalAuthorityStatusDAO = new DAO('moj/er-dashboard/local-authority-status', {
    post: function(body) {
      return {
        uri: this.resource,
        transform: basicDataTransform,
        body: replaceAllObjKeys(body, _.snakeCase),
      }
    }
  });

  module.exports.erUploadStats = new DAO('moj/er-dashboard/upload-stats', {
    get: function() {
      return {
        uri: this.resource,
        transform: basicDataTransform,
      }
    }
  });

  module.exports.localAuthoritiesDAO = new DAO('moj/er-dashboard/local-authorities', {
    get: function() {
      return {
        uri: this.resource,
        transform: basicDataTransform,
      }
    }
  });

  module.exports.localAuthorityInfoDAO = new DAO('moj/er-dashboard/local-authority-info/{laCode}', {
    get: function(laCode) {
      return {
        uri: this.resource.replace('{laCode}', laCode),
        transform: basicDataTransform,
      }
    }
  });

  module.exports.localAuthorityEmailsDAO = new DAO('moj/LaExport/email-addresses', {
    get: function(status) {
      return {
        uri: this.resource + (status === 'active' ? '?active_only=true' : ''),
        transform: basicDataTransform,
      }
    }
  });
  
  module.exports.changeLaActiveStatus = new DAO('moj/er-administration/{status}-la', {
    put: function(body, status) {
      return {
        uri: this.resource.replace('{status}', status),
        body: replaceAllObjKeys(body, _.snakeCase),
      }
    }
  });
  
  module.exports.sendLaEmailDAO = new DAO('moj/notification/send-la-reminder', {
    post: function(laCodes, notificationType) {
      return {
        uri: this.resource,
        body: replaceAllObjKeys({ laCodes, notificationType }, _.snakeCase),
        transform: basicDataTransform,
      }
    }
  });

  module.exports.editLocalauthorityNotesDAO = new DAO('moj/er-dashboard/notes', {
    put: function(body) {
      return {
        uri: this.resource,
        body: replaceAllObjKeys(body, _.snakeCase),
      }
    }
  });

  module.exports.erDeadlineDAO = new DAO('moj/er-administration/deadline', {
    put: function(body) {
      return {
        uri: this.resource,
        transform: basicDataTransform,
        body: replaceAllObjKeys(body, _.snakeCase),
      };
    }
  });

  module.exports.markEmailDeliveredDAO = new DAO('moj/er-administration/mark-delivered', {
    put: function(body) {
      return {
        uri: this.resource,
        body: replaceAllObjKeys(body, _.snakeCase),
        transform: basicDataTransform,
      }
    }
  });
  
  module.exports.changeEmailRequestStatus = new DAO('moj/er-administration/email-sent', {
    put: function(body) {
      return {
        uri: this.resource,
        body: replaceAllObjKeys(body, _.snakeCase),
      }
    }
  });

  module.exports.editLaUsersDAO = new DAO('moj/er-administration/local-authorities/{laCode}/users', {
    post: function(laCode, body) {
      return {
        uri: this.resource.replace('{laCode}', laCode),
        body: replaceAllObjKeys(body, _.snakeCase),
        transform: data => {
          delete data['_headers'];
          return replaceAllObjKeys(Object.values(data), _.camelCase);
        },
      }
    },
    delete: function(laCode, body) {
      return {
        uri: this.resource.replace('{laCode}', laCode),
        body: replaceAllObjKeys(body, _.snakeCase),
        transform: data => {
          delete data['_headers'];
          return replaceAllObjKeys(Object.values(data), _.camelCase);
        },
      }
    }
  });

  module.exports.resendLaUserInvite = new DAO('moj/er-administration/local-authorities/{laCode}/users/resend-invitation', {
    post: function(laCode, body) {
      return {
        uri: this.resource.replace('{laCode}', laCode),
        body: replaceAllObjKeys(body, _.snakeCase),
        transform: data => {
          delete data['_headers'];
          return replaceAllObjKeys(Object.values(data), _.camelCase);
        },
      }
    }
  });

})();
