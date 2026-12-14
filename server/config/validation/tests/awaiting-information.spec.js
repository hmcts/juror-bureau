/* eslint-disable no-undef */
(function() {
  'use strict';

  const validate = require('validate.js');
  const awaitingInformationValidator = require('../awaiting-information');

  describe('Awaiting information validators:', function() {
    it('accepts a selected source', function() {
      const req = { session: { hasModAccess: true } };

      const result = validate({ awaitingInformation: 'Juror' }, awaitingInformationValidator(req));

      expect(result).to.be.undefined;
    });

    it('returns the MOD message when no source is selected', function() {
      const req = { session: { hasModAccess: true } };

      const result = validate({ awaitingInformation: '' }, awaitingInformationValidator(req));

      expect(result.awaitingInformation[0].details).to.equal(
        'Select whether you’re waiting for information from either the juror, court or translation unit'
      );
    });

    it('returns the bureau message when no source is selected', function() {
      const req = { session: { hasModAccess: false } };

      const result = validate({}, awaitingInformationValidator(req));

      expect(result.awaitingInformation[0].details).to.equal('Select who the bureau is waiting for a reply from');
    });
  });
})();
