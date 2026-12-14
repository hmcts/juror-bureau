/* eslint-disable */
(function() {
  'use strict';

  const validator = require('../deferral');

  describe('Deferral validators:', function() {
    it('accepts a refused deferral', function() {
      const result = validator({
        deferralReason: 'A',
        deferralDecision: 'refuseDeferral',
      });

      expect(result).to.be.undefined;
    });

    it('requires a reason and decision', function() {
      const result = validator({ deferralReason: '', deferralDecision: '' });

      expect(result.deferralReason[0].details).to.equal('Select a reason for the deferral request');
      expect(result.deferralDecision[0].details).to.equal('Select your decision about this deferral request');
    });

    it('requires a date selection when accepting a deferral', function() {
      const result = validator({
        deferralReason: 'A',
        deferralDecision: 'acceptDeferral',
        deferralDateSelection: '',
      });

      expect(result.deferralDateSelection[0].details).to.equal('Select a date or choose another date');
    });

    it('accepts a supplied deferral date selection', function() {
      const result = validator({
        deferralReason: 'A',
        deferralDecision: 'acceptDeferral',
        deferralDateSelection: '01/02/2025',
      });

      expect(result).to.be.undefined;
    });

    it('accepts another date within 12 months of the hearing date', function() {
      const result = validator({
        deferralReason: 'A',
        deferralDecision: 'acceptDeferral',
        deferralDateSelection: 'otherDate',
        deferralDate: '01/06/2025',
        hearingDate: '01/01/2025',
      });

      expect(result).to.be.undefined;
    });

    ['', 'not-a-date', '31/12/2024', '02/01/2026'].forEach(function(deferralDate) {
      it(`rejects the invalid alternative deferral date "${deferralDate}"`, function() {
        const result = validator({
          deferralReason: 'A',
          deferralDecision: 'acceptDeferral',
          deferralDateSelection: 'otherDate',
          deferralDate,
          hearingDate: '01/01/2025',
        });

        expect(result.deferralDate[0].details).to.equal('Enter a valid deferral date');
      });
    });
  });
})();
