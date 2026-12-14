/* eslint-disable */
(function() {
  'use strict';

  const validator = require('../pool-create-select');

  describe('Pool create selection validators:', function() {
    it('accepts a selected pool type', function() {
      const result = validator({ poolCreateSelect: 'court-only' });

      expect(result).to.be.undefined;
    });

    it('requires a pool type selection', function() {
      const result = validator({ poolCreateSelect: '' });

      expect(result.poolCreateSelect[0].summary).to.equal('Select which kind of pool you want to create');
      expect(result.poolCreateSelect[0].details).to.equal('Select which kind of pool you want to create');
    });
  });
})();
