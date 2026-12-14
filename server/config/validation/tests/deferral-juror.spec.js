/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../deferral-juror');

  describe('Deferral juror validators:', function() {
    it('accepts a deferral reason and option', function() {
      const result = validate({ deferralReason: 'A', deferralOption: '01/01/2025' }, validator());

      expect(result).to.be.undefined;
    });

    it('requires a deferral reason and option', function() {
      const result = validate({ deferralReason: '', deferralOption: '' }, validator());

      expect(result.deferralReason[0].details).to.equal('Select a reason for the deferral request');
      expect(result.deferralOption[0].details).to.equal('Select a date to defer to');
    });
  });
})();
