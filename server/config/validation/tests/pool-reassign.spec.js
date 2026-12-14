/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../pool-reassign');

  describe('Pool reassign validators:', function() {
    it('accepts one selected juror', function() {
      const result = validate({ selectedJurors: '123456789' }, validator());

      expect(result).to.be.undefined;
    });

    it('accepts multiple selected jurors', function() {
      const result = validate({ selectedJurors: ['123456789', '987654321'] }, validator());

      expect(result).to.be.undefined;
    });

    it('requires at least one selected juror', function() {
      const result = validate({}, validator());

      expect(result.selectedJurors[0].summary).to.equal('Select at least one juror');
      expect(result.selectedJurors[0].details).to.deep.equal(['Select at least one juror']);
    });
  });
})();
