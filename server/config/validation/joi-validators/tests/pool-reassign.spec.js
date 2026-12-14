/* eslint-disable */
(function() {
  'use strict';

  const validator = require('../pool-reassign');

  describe('Pool reassign validators:', function() {
    it('accepts one selected juror', function() {
      const result = validator({ selectedJurors: '123456789' });

      expect(result).to.be.undefined;
    });

    it('accepts multiple selected jurors', function() {
      const result = validator({ selectedJurors: ['123456789', '987654321'] });

      expect(result).to.be.undefined;
    });

    it('requires at least one selected juror', function() {
      const result = validator({});

      expect(result.selectedJurors[0].summary).to.equal('Select at least one juror');
      expect(result.selectedJurors[0].details).to.equal('Select at least one juror');
    });
  });
})();
