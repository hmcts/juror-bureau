;(function () {
  'use strict';

  const { Logger } = require('./');

  const config = require('../../config/environment')();
  let spy;

  function createLogger (overrides = {}) {
    const logger = new Logger({ ...config, ...overrides });

    logger.initLogger();
    return Logger.instance;
  }

  describe('Logging Component:', function () {

    it('should contain at least one transport', function () {
      const logger = createLogger({ logConsole: 'trace' });

      expect(logger.transports.length).not.to.equal(0);
    });

    it('should only contain console transport if config.logConsole is not false', function () {
      const loggerWithConsole = createLogger({ logConsole: 'trace' });
      const transportsWithConsoleCount = loggerWithConsole.transports.length;
      const loggerWithoutConsole = createLogger({ logConsole: false });
      const transportsWithoutConsoleCount = loggerWithoutConsole.transports.length;

      expect(transportsWithoutConsoleCount).to.equal(transportsWithConsoleCount - 1);
    });

    it('should log a trace entry', function () {
      const logger = createLogger({ logConsole: 'trace' });

      spy = sinon.spy(logger, 'trace');
      logger.trace('This is a trace');
      expect(spy.withArgs('This is a trace').calledOnce).to.equal(true);
    });

    it('should log a debug entry', function () {
      const logger = createLogger({ logConsole: 'trace' });

      spy = sinon.spy(logger, 'debug');
      logger.debug('This is a debug');
      expect(spy.withArgs('This is a debug').calledOnce).to.equal(true);
    });

    it('should log an info entry', function () {
      const logger = createLogger({ logConsole: 'trace' });

      spy = sinon.spy(logger, 'info');
      logger.info('This is an info');
      expect(spy.withArgs('This is an info').calledOnce).to.equal(true);
    });

    it('should log a warn entry', function () {
      const logger = createLogger({ logConsole: 'trace' });

      spy = sinon.spy(logger, 'warn');
      logger.warn('This is a warn');
      expect(spy.withArgs('This is a warn').calledOnce).to.equal(true);
    });

    it('should log a crit entry', function () {
      const logger = createLogger({ logConsole: 'trace' });

      spy = sinon.spy(logger, 'crit');
      logger.crit('This is a crit');
      expect(spy.withArgs('This is a crit').calledOnce).to.equal(true);
    });

    it('should log a fatal entry', function () {
      const logger = createLogger({ logConsole: 'trace' });

      spy = sinon.spy(logger, 'fatal');
      logger.fatal('This is a fatal');
      expect(spy.withArgs('This is a fatal').calledOnce).to.equal(true);
    });

    it('should preserve metadata when logging an object', function (done) {
      const logger = createLogger({ logConsole: 'trace' });

      logger.once('data', (entry) => {
        expect(entry.message).to.equal('This is a fatal with data');
        expect(entry.hello).to.equal('world');
        done();
      });
      logger.fatal('This is a fatal with data', { hello: 'world' });
    });

  });

})();
