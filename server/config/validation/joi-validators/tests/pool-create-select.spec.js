'use strict';

const validator = require('../pool-create-select');

describe('Pool create selection validators:', () => {
  it('accepts a selected pool type', () => {
    const result = validator({ poolCreateSelect: 'court-only' });

    expect(result).to.be.undefined;
  });

  it('requires a pool type selection', () => {
    const result = validator({ poolCreateSelect: '' });

    expect(result.poolCreateSelect[0].summary).to.equal('Select which kind of pool you want to create');
    expect(result.poolCreateSelect[0].details).to.equal('Select which kind of pool you want to create');
  });
});
