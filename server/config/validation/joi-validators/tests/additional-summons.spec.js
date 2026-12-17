'use strict';

const additionalSummonsVal = require('../additional-summons');

describe('Additional summons validators:', () => {
  it('should validate the additional summons form - happy path', () => {
    const mockRequest = {
      citizensToSummon: 10,
      postcodes: ['CH1', 'CH2'],
    };

    const validatorResult = additionalSummonsVal(mockRequest, 50);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the additional summons form - happy path single postcode', () => {
    const mockRequest = {
      citizensToSummon: 10,
      postcodes: 'CH1',
    };

    const validatorResult = additionalSummonsVal(mockRequest, 50);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the additional summons form - missing postcodes', () => {
    const mockRequest = {
      citizensToSummon: 10,
    };

    const validatorResult = additionalSummonsVal(mockRequest, 50);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('postcodes');
    expect(validatorResult.postcodes).to.be.instanceof(Array);
    expect(validatorResult.postcodes).to.be.of.length(1);
    expect(validatorResult.postcodes[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.postcodes[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.postcodes[0].summary).to.equal('Postcodes to summon from is missing');
    expect(validatorResult.postcodes[0].details).to.equal('Select at least one postcode to summon from');
  });

  it('should validate the additional summons form - missing number of citizens to summon', () => {
    const mockRequest = {
      citizensToSummon: '',
      postcodes: 'CH1',
    };

    const validatorResult = additionalSummonsVal(mockRequest, 50);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('citizensToSummon');
    expect(validatorResult.citizensToSummon).to.be.instanceof(Array);
    expect(validatorResult.citizensToSummon).to.be.of.length(1);
    expect(validatorResult.citizensToSummon[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.citizensToSummon[0].summary).to.equal('Number of citizens to summon is missing');
    expect(validatorResult.citizensToSummon[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.citizensToSummon[0].details).to.equal('Enter the number of citizens to summon');
  });

  it('should validate the additional summons form - invalid number of citizens to summon', () => {
    const mockRequest = {
      citizensToSummon: 'aa',
      postcodes: 'CH1',
    };

    const validatorResult = additionalSummonsVal(mockRequest, 50);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('citizensToSummon');
    expect(validatorResult.citizensToSummon).to.be.instanceof(Array);
    expect(validatorResult.citizensToSummon).to.be.of.length(1);
    expect(validatorResult.citizensToSummon[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.citizensToSummon[0].summary).to.equal('Number of citizens to summon is wrong');
    expect(validatorResult.citizensToSummon[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.citizensToSummon[0].details).to.equal('Number of citizens to summon is wrong');
  });

  it('should reject a number of citizens that exceeds the yield', () => {
    const mockRequest = {
      citizensToSummon: 51,
      postcodes: 'CH1',
    };

    const validatorResult = additionalSummonsVal(mockRequest, 50);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('citizensToSummon');
    expect(validatorResult.citizensToSummon).to.be.instanceof(Array);
    expect(validatorResult.citizensToSummon).to.be.of.length(1);
    expect(validatorResult.citizensToSummon[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.citizensToSummon[0].summary).to.equal(
      'The number of citizens summoned is too high and exceeds the yield',
    );
    expect(validatorResult.citizensToSummon[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.citizensToSummon[0].details).to.equal(
      'The number of citizens summoned is too high and exceeds the yield',
    );
  });

});
