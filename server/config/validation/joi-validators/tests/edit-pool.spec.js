'use strict';

const editPoolVal = require('../edit-pool');

describe('Edit pool validators:', () => {
  it('should validate the edit pool form - happy path', () => {
    const mockRequest = {
      noOfJurors: 10,
      reasonForChange: 'Why not',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '400', 100);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the edit pool form - empty for change', () => {
    const mockRequest = {
      noOfJurors: 10,
      reasonForChange: '',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '400', 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('reasonForChange');
    expect(validatorResult.reasonForChange).to.be.instanceof(Array);
    expect(validatorResult.reasonForChange).to.be.of.length(1);
    expect(validatorResult.reasonForChange[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.reasonForChange[0].summary).to.equal('Please enter a reason for this change');
    expect(validatorResult.reasonForChange[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.reasonForChange[0].details).to.equal('Please enter a reason for this change');
  });

  it('should validate the edit pool form - missing number of jurors', () => {
    const mockRequest = {
      noOfJurors: '',
      reasonForChange: 'Why not',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '400', 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('noOfJurors');
    expect(validatorResult.noOfJurors).to.be.instanceof(Array);
    expect(validatorResult.noOfJurors).to.be.of.length(1);
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.noOfJurors[0].summary).to.equal('Number of jurors is missing');
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.noOfJurors[0].details).to.equal('Enter the number of jurors');
  });

  it('should validate the edit pool form - bureau user and number of jurors too high', () => {
    const mockRequest = {
      noOfJurors: 100,
      reasonForChange: 'Why not',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '400', 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('noOfJurors');
    expect(validatorResult.noOfJurors).to.be.instanceof(Array);
    expect(validatorResult.noOfJurors).to.be.of.length(1);
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.noOfJurors[0].summary).to.equal('Number of jurors is too high');
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.noOfJurors[0].details).to.equal('Enter a number lower than or equal to 50');
  });

  it('should validate the edit pool form - court user and number of jurors too low', () => {
    const mockRequest = {
      noOfJurors: 50,
      reasonForChange: 'Why not',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '401', 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('noOfJurors');
    expect(validatorResult.noOfJurors).to.be.instanceof(Array);
    expect(validatorResult.noOfJurors).to.be.of.length(1);
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.noOfJurors[0].summary).to.equal('Number of jurors is too low');
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.noOfJurors[0].details).to.equal('Enter a number higher than or equal to 100');
  });

  it('should validate the edit pool form - invalid number of jurors', () => {
    const mockRequest = {
      noOfJurors: 'aa',
      reasonForChange: 'Why not',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '401', 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('noOfJurors');
    expect(validatorResult.noOfJurors).to.be.instanceof(Array);
    expect(validatorResult.noOfJurors).to.be.of.length(1);
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.noOfJurors[0].summary).to.equal('Number of jurors is wrong');
    expect(validatorResult.noOfJurors[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.noOfJurors[0].details).to.equal('Number of jurors is wrong');
  });

  it('should validate the edit pool form - negative number of jurors', () => {
    const mockRequest = {
      noOfJurors: -1,
      reasonForChange: 'Why not',
    };

    const validatorResult = editPoolVal(mockRequest, 50, '400', 100);

    expect(validatorResult.noOfJurors[0].summary).to.equal('Number of jurors is wrong');
    expect(validatorResult.noOfJurors[0].details).to.equal('Number of jurors is wrong');
  });

});
