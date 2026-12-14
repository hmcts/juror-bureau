'use strict';

const respondedValidator = require('../responded');

describe('Responded validators:', () => {
  it('accepts confirmation that the reply can be marked as responded', () => {
    const result = respondedValidator({ responded: 'yes' });

    expect(result).to.be.undefined;
  });

  it('requires confirmation that the reply can be marked as responded', () => {
    const result = respondedValidator({ responded: '' });

    expect(result.responded[0].details).to.equal('Confirm that the reply can be marked as \'responded\'');
  });
});
