/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../deferral');

  describe('Deferral validators:', function() {
    it('accepts a refused deferral', function() {
      const result = validate({
        deferralReason: 'A',
        deferralDecision: 'refuseDeferral',
      }, validator());

      expect(result).to.be.undefined;
    });

    it('requires a reason and decision', function() {
      const result = validate({ deferralReason: '', deferralDecision: '' }, validator());

      expect(result.deferralReason[0].details).to.equal('Select a reason for the deferral request');
      expect(result.deferralDecision[0].details).to.equal('Select your decision about this deferral request');
    });

    it('requires a date selection when accepting a deferral', function() {
      const result = validate({
        deferralReason: 'A',
        deferralDecision: 'acceptDeferral',
        deferralDateSelection: '',
      }, validator());

      expect(result.deferralDateSelection[0].details).to.equal('Select a date or choose another date');
    });

    it('accepts a supplied deferral date selection', function() {
      const result = validate({
        deferralReason: 'A',
        deferralDecision: 'acceptDeferral',
        deferralDateSelection: '01/02/2025',
      }, validator());

      expect(result).to.be.undefined;
    });

    it('accepts another date within 12 months of the hearing date', function() {
      const result = validate({
        deferralReason: 'A',
        deferralDecision: 'acceptDeferral',
        deferralDateSelection: 'otherDate',
        deferralDate: '01/06/2025',
        hearingDate: '01/01/2025',
      }, validator());

      expect(result).to.be.undefined;
    });

    ['', 'not-a-date', '31/12/2024', '02/01/2026'].forEach(function(deferralDate) {
      it(`rejects the invalid alternative deferral date "${deferralDate}"`, function() {
        const result = validate({
          deferralReason: 'A',
          deferralDecision: 'acceptDeferral',
          deferralDateSelection: 'otherDate',
          deferralDate,
          hearingDate: '01/01/2025',
        }, validator());

        expect(result.deferralDate[0].details).to.equal('Enter a valid deferral date');
      });
    });
  });
})();
