/* eslint-disable no-undef */
(function() {
  'use strict';

  const respondedValidator = require('../responded');

  describe('Responded validators:', function() {
    it('accepts confirmation that the reply can be marked as responded', function() {
      const result = respondedValidator({ responded: 'yes' });

      expect(result).to.be.undefined;
    });

    it('requires confirmation that the reply can be marked as responded', function() {
      const result = respondedValidator({ responded: '' });

      expect(result.responded[0].details).to.equal('Confirm that the reply can be marked as \'responded\'');
    });
  });
})();
