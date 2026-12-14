/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../excusal');

  describe('Excusal validators:', function() {
    it('accepts an excusal reason and decision', function() {
      const result = validate({ excusalCode: 'A', excusalDecision: 'GRANT' }, validator());

      expect(result).to.be.undefined;
    });

    it('requires an excusal reason and decision', function() {
      const result = validate({ excusalCode: '', excusalDecision: '' }, validator());

      expect(result.excusalCode[0].details).to.equal('Select a reason for the excusal request');
      expect(result.excusalDecision[0].details).to.equal('Select your decision for this excusal request');
    });
  });
})();
