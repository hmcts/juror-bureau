// OpenTelemetry maps service.name to the Application Insights cloud role.
process.env.OTEL_SERVICE_NAME = 'juror-bureau';

const appInsights = require('applicationinsights');
const secretsConfig = require('config');

module.exports.AppInsights = class AppInsights {
  static defaultClient;

  constructor () {
    const appInsightsString = secretsConfig.get('secrets.juror.app-insights-connection-string');

    if (appInsightsString) {
      console.log('Starting Appinsights');

      appInsights.setup(appInsightsString)
        .setAutoCollectConsole(true, true)
        .setSendLiveMetrics(true);

      AppInsights.defaultClient = appInsights.defaultClient;
      appInsights.start();
    }
  }

  static client () {
    return this.defaultClient;
  }

};
