/// Based on this gist: https://gist.github.com/rtgibbons/7354879

;(function () {
  'use strict';

  const winston = require('winston');
  const { checkDirectoryCreate } = require('../../lib/utils');
  const customColors = {
    trace: 'white',
    debug: 'green',
    info: 'green',
    warn: 'yellow',
    crit: 'red',
    fatal: 'red',
  };
  const levels = {
    fatal: 0,
    crit: 1,
    warn: 2,
    info: 3,
    debug: 4,
    trace: 5,
  };
  const { applyRedaction } = require('./pii-redactor');

  winston.addColors(customColors);

  module.exports.Logger = class Logger {
    constructor (config) {
      this.config = config;

      this.transports = [];
      this.origLog = null;
      this.args = null;
    }

    initLogger (app) {
      if (this.config.logConsole) {
        this.transports.push(new winston.transports.Console({
          level: this.config.logConsole,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.colorize(),
            winston.format.simple(),
          ),
        }));
      }
      // Setup the actual logger
      Logger.instance = winston.createLogger({
        level: this.config.logConsole || 'trace',
        levels: levels,
        transports: this.transports,
      });

      // Ensure log directory exists
      checkDirectoryCreate(this.config.logPath);

      if (!this.config.logSanitisationDisabled) {
        applyRedaction(Logger.instance);
      }

      if (app) {
        // attach to the app object
        app.logger = Logger.instance;
      }
    }
  };
})();
