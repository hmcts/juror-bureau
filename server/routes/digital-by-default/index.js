(() => {
  'use strict';

  const controller = require('./digital-by-default.controller');
  const auth = require('../../components/auth');
  const { isSystemAdministrator } = require('../../components/auth/user-type');

  module.exports = function(app) {

    app.get(
      '/dashboard',
      'digital-by-default.dashboard.get',
      controller.getDashboard(app)
    );

    app.post(
      '/dashboard',
      'digital-by-default.dashboard.post',
      controller.postDashboard(app)
    );

    app.get(
      '/digital-by-default/dashboard/age-demographic.csv',
      'digital-by-default.age-demographic.csv',
      controller.downloadAgeDemographicCsv(app)
    );

    app.get(
      '/digital-by-default/dashboard/response-times.csv',
      'digital-by-default.response-time.csv',
      controller.downloadResponseTimeCsv(app)
    );

    app.get(
      '/digital-by-default/dashboard/response-rate.csv',
      'digital-by-default.response-rate.csv',
      controller.downloadResponseRateCsv(app)
    );

  };

})();
