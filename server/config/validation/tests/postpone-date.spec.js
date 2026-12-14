/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../postpone-date');

  describe('Postpone date selection validators:', function() {
    it('accepts a new service start date', function() {
      const result = validate({ postponeTo: '01/01/2025' }, validator());

      expect(result).to.be.undefined;
    });

    it('requires a new service start date', function() {
      const result = validate({ postponeTo: '' }, validator());

      expect(result.postponeTo[0].summary).to.equal('Enter a new service start date to postpone to');
      expect(result.postponeTo[0].details).to.equal('Enter a new service start date to postpone to');
    });
  });
})();
