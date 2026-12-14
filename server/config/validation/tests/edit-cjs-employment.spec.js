/* eslint-disable no-undef */
(function() {
  'use strict';

  const validate = require('validate.js');
  const editCjsEmploymentValidator = require('../edit-cjs-employment');

  const validateRequest = (body) => validate(body, editCjsEmploymentValidator());

  describe('Edit CJS employment validators:', function() {
    it('accepts a person who was not directly employed by a CJS organisation', function() {
      const result = validateRequest({ cjsEmployed: 'No' });

      expect(result).to.be.undefined;
    });

    it('requires an answer to the CJS employment question', function() {
      const result = validateRequest({ cjsEmployed: '' });

      expect(result.cjsEmployed[0].summary).to.equal(
        'Answer yes if the person was employed directly by any of these organisations. If they worked as a third party subcontractor, answer no.'
      );
    });

    it('requires at least one employer when CJS employment is selected', function() {
      const result = validateRequest({ cjsEmployed: 'Yes', cjsEmployer: [] });

      expect(result.cjsEmployer[0].details).to.equal(
        'Tick any organisations the person worked for directly (not as a third party or subcontractor)'
      );
    });

    [
      ['Police Force', 'cjsPoliceDetails', 'Please give details of where and when the person worked for the police'],
      ['HM Prison Service', 'cjsPrisonDetails', 'Please give details of where and when the person worked for HM Prison Service'],
      ['Other', 'cjsEmployerDetails', 'Please give details of where and when the person has worked for another Criminal Justice System employer'],
    ].forEach(function([employer, field, message]) {
      it(`requires supporting details when ${employer} is selected`, function() {
        const result = validateRequest({ cjsEmployed: 'Yes', cjsEmployer: [employer], [field]: '' });

        expect(result[field][0].details).to.equal(message);
      });
    });

    it('accepts supporting details for all selected employers', function() {
      const result = validateRequest({
        cjsEmployed: 'Yes',
        cjsEmployer: ['Police Force', 'HM Prison Service', 'Other'],
        cjsPoliceDetails: 'Police details',
        cjsPrisonDetails: 'Prison details',
        cjsEmployerDetails: 'Other employer details',
      });

      expect(result).to.be.undefined;
    });

    ['cjsPoliceDetails', 'cjsPrisonDetails', 'cjsEmployerDetails'].forEach(function(field) {
      it(`limits ${field} to 1000 characters`, function() {
        const result = validateRequest({ cjsEmployed: 'No', [field]: 'a'.repeat(1001) });

        expect(result[field][0].details).to.equal('Please ensure that your response is not too long');
      });
    });
  });
})();
