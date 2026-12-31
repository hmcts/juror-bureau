'use strict';

const requestPoolVal = require('../request-pool');

describe('Pool request validators:', () => {
  it('should validate the pool details - happy path', () => {
    const mockRequest = {
      poolType: 'CRO',
      numberOfJurorsRequired: 100,
    };

    const validatorResult = requestPoolVal.poolDetails(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the pool details - empty pool type', () => {
    const mockRequest = {
      numberOfJurorsRequired: 100,
    };

    const validatorResult = requestPoolVal.poolDetails(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolType');
    expect(validatorResult.poolType).to.be.an.instanceof(Array);
    expect(validatorResult.poolType).to.be.of.length(1);
    expect(validatorResult.poolType[0]).to.be.an('object');
    expect(validatorResult.poolType[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolType[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolType[0].summary).to.equal('Pool type is missing');
    expect(validatorResult.poolType[0].details).to.equal('Select a pool type');
  });

  it('should validate the pool details - empty number of jurors required', () => {
    const mockRequest = {
      poolType: 'CRO',
      numberOfJurorsRequired: '',
    };

    const validatorResult = requestPoolVal.poolDetails(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfJurorsRequired');
    expect(validatorResult.numberOfJurorsRequired).to.be.an.instanceof(Array);
    expect(validatorResult.numberOfJurorsRequired).to.be.of.length(1);
    expect(validatorResult.numberOfJurorsRequired[0]).to.be.an('object');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfJurorsRequired[0].summary).to.equal('Number of jurors required is missing');
    expect(validatorResult.numberOfJurorsRequired[0].details).to.equal('Enter the number of jurors required');
  });

  it('should validate the pool details - invalid number of jurors required', () => {
    const mockRequest = {
      poolType: 'CRO',
      numberOfJurorsRequired: 'hello',
    };

    const validatorResult = requestPoolVal.poolDetails(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfJurorsRequired');
    expect(validatorResult.numberOfJurorsRequired).to.be.an.instanceof(Array);
    expect(validatorResult.numberOfJurorsRequired).to.be.of.length(1);
    expect(validatorResult.numberOfJurorsRequired[0]).to.be.an('object');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfJurorsRequired[0].summary).to.equal('Number of jurors required is wrong');
    expect(validatorResult.numberOfJurorsRequired[0].details).to.equal('Number of pool members must be a number');
  });

  it('should validate the pool details - high number of jurors required', () => {
    const mockRequest = {
      poolType: 'CRO',
      numberOfJurorsRequired: 3001,
    };

    const validatorResult = requestPoolVal.poolDetails(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfJurorsRequired');
    expect(validatorResult.numberOfJurorsRequired).to.be.an.instanceof(Array);
    expect(validatorResult.numberOfJurorsRequired).to.be.of.length(1);
    expect(validatorResult.numberOfJurorsRequired[0]).to.be.an('object');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfJurorsRequired[0].summary).to.equal('Number of jurors required is too high');
    expect(validatorResult.numberOfJurorsRequired[0].details).to.equal('Enter a number that is less than 3,000');
  });

  it('should validate the pool details - low number of jurors required', () => {
    const mockRequest = {
      poolType: 'CRO',
      numberOfJurorsRequired: -1,
    };

    const validatorResult = requestPoolVal.poolDetails(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfJurorsRequired');
    expect(validatorResult.numberOfJurorsRequired).to.be.an.instanceof(Array);
    expect(validatorResult.numberOfJurorsRequired).to.be.of.length(1);
    expect(validatorResult.numberOfJurorsRequired[0]).to.be.an('object');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfJurorsRequired[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfJurorsRequired[0].summary).to.equal('Number of jurors required is wrong');
    expect(validatorResult.numberOfJurorsRequired[0].details).to.equal('Number of pool members cannot be negative');
  });

  it('should validate the pool type alone - happy path', () => {
    const mockRequest = {
      poolType: 'CRO',
    };

    const validatorResult = requestPoolVal.poolType(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the court name or location - happy path', () => {
    const mockRequest = {
      courtNameOrLocation: '100',
    };

    const validatorResult = requestPoolVal.courtNameOrLocation(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the court name or location - empty court name or location', () => {
    const mockRequest = {};

    const validatorResult = requestPoolVal.courtNameOrLocation(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('courtNameOrLocation');
    expect(validatorResult.courtNameOrLocation).to.be.instanceof(Array);
    expect(validatorResult.courtNameOrLocation).to.be.of.length(1);
    expect(validatorResult.courtNameOrLocation[0]).to.be.an('object');
    expect(validatorResult.courtNameOrLocation[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.courtNameOrLocation[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.courtNameOrLocation[0].summary).to.equal('Enter the name or location code for a court');
    expect(validatorResult.courtNameOrLocation[0].details).to.equal('Court name or location is missing');
  });

  it('should validate the pool number - happy path', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '100240101',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the pool number - pool number exists', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [{
          poolNumber: '100240101',
        }],
      },
      body: {
        poolNumber: '100240101',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number is already being used');
  });

  it('should validate the pool number - pool number is empty', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Please enter a pool number');
  });

  it('should validate the pool number - pool number is less than the required length of 9', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '10024010',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number must have a minimum of 9 characters');
  });

  it('should validate the pool number - pool number is more than the required length of 9', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '1002401010',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number must have a maximum of 9 characters');
  });

  it('should validate the pool number - pool number does not match the court code', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '101',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '100240101',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number must use court location code');
  });

  it('should validate the pool number - pool number does not match the year of attendance', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '100230101',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number must use year of attendance date');
  });

  it('should validate the pool number - pool number does not match the month of attendance', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '100240201',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number must use month of attendance date');
  });

  it('should validate the pool number - invalid pool number sequence', () => {
    const mockRequest = {
      session: {
        poolDetails: {
          courtCode: '100',
          attendanceDate: '01/01/2024',
        },
        poolNumbers: [],
      },
      body: {
        poolNumber: '100240100',
      },
    };

    const validatorResult = requestPoolVal.poolNumber(mockRequest.body, mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolNumber');
    expect(validatorResult.poolNumber).to.be.an.instanceof(Array);
    expect(validatorResult.poolNumber).to.be.of.length(1);
    expect(validatorResult.poolNumber[0]).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number is wrong');
    expect(validatorResult.poolNumber[0].details).to.equal('Pool number sequence must be between 00 and 99');
  });

  it('should validate the attendance time - happy path', () => {
    const mockRequest = {
      attendanceTimeHour: '10',
      attendanceTimeMinute: '30',
    };

    const validatorResult = requestPoolVal.attendanceTime(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the attendance time - empty hour and empty minute', () => {
    const mockRequest = {
      attendanceTimeHour: '',
      attendanceTimeMinute: '',
    };

    const validatorResult = requestPoolVal.attendanceTime(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceTimeHour');
    expect(validatorResult.attendanceTimeHour).to.be.instanceof(Array);
    expect(validatorResult.attendanceTimeHour[0]).to.be.an('object');
    expect(validatorResult.attendanceTimeHour[0].summary).to.equal('Please enter an attendance hour');
    expect(validatorResult.attendanceTimeHour[0].details).to.equal('Please enter an attendance hour');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceTimeMinute');
    expect(validatorResult.attendanceTimeMinute).to.be.instanceof(Array);
    expect(validatorResult.attendanceTimeMinute[0]).to.be.an('object');
    expect(validatorResult.attendanceTimeMinute[0].summary).to.equal('Please enter an attendance minute');
    expect(validatorResult.attendanceTimeMinute[0].details).to.equal('Please enter an attendance minute');
  });

  it('should validate the attendance time - invalid hour and invalid minute', () => {
    const mockRequest = {
      attendanceTimeHour: 'hh',
      attendanceTimeMinute: 'mm',
    };

    const validatorResult = requestPoolVal.attendanceTime(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceTimeHour');
    expect(validatorResult.attendanceTimeHour).to.be.instanceof(Array);
    expect(validatorResult.attendanceTimeHour[0]).to.be.an('object');
    expect(validatorResult.attendanceTimeHour[0].summary).to.equal('Please check your attendance hour');
    expect(validatorResult.attendanceTimeHour[0].details).to.equal(
      'Please enter the hour as a number. For example, 6 for 6am or 18 for 6pm',
    );
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceTimeMinute');
    expect(validatorResult.attendanceTimeMinute).to.be.instanceof(Array);
    expect(validatorResult.attendanceTimeMinute[0]).to.be.an('object');
    expect(validatorResult.attendanceTimeMinute[0].summary).to.equal('Please check your attendance minute');
    expect(validatorResult.attendanceTimeMinute[0].details).to.equal(
      'Please enter the minute as a number. For example, 15',
    );
  });

  it('should validate the attendance time - out of range', () => {
    const mockRequest = {
      attendanceTimeHour: '24',
      attendanceTimeMinute: '60',
    };

    const validatorResult = requestPoolVal.attendanceTime(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceTimeHour');
    expect(validatorResult.attendanceTimeHour).to.be.instanceof(Array);
    expect(validatorResult.attendanceTimeHour[0]).to.be.an('object');
    expect(validatorResult.attendanceTimeHour[0].summary).to.equal('Please check your attendance hour');
    expect(validatorResult.attendanceTimeHour[0].details).to.equal('Please enter an hour between 0 and 23');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceTimeMinute');
    expect(validatorResult.attendanceTimeMinute).to.be.instanceof(Array);
    expect(validatorResult.attendanceTimeMinute[0]).to.be.an('object');
    expect(validatorResult.attendanceTimeMinute[0].summary).to.equal('Please check your attendance minute');
    expect(validatorResult.attendanceTimeMinute[0].details).to.equal('Please enter a minute between 0 and 59');
  });

  it('should validate the number of deferrals - happy path', () => {
    const mockRequest = {
      numberOfDeferrals: 50,
    };

    const validatorResult = requestPoolVal.numberOfDeferrals(mockRequest, 100);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the number of deferrals - number of deferrals is missing', () => {
    const mockRequest = {
      numberOfDeferrals: '',
    };

    const validatorResult = requestPoolVal.numberOfDeferrals(mockRequest, 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfDeferrals');
    expect(validatorResult.numberOfDeferrals).to.be.instanceof(Array);
    expect(validatorResult.numberOfDeferrals[0]).to.be.an('object');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfDeferrals[0].summary).to.equal('Number of deferrals is missing');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfDeferrals[0].details).to.equal(
      'Enter the number of deferrals to be included. For no deferrals enter 0',
    );
  });

  it('should validate the number of deferrals - invalid number of deferrals', () => {
    const mockRequest = {
      numberOfDeferrals: 'xx',
    };

    const validatorResult = requestPoolVal.numberOfDeferrals(mockRequest, 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfDeferrals');
    expect(validatorResult.numberOfDeferrals).to.be.instanceof(Array);
    expect(validatorResult.numberOfDeferrals[0]).to.be.an('object');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfDeferrals[0].summary).to.equal('Number of deferrals is wrong');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfDeferrals[0].details).to.equal('Enter only numbers, not letters');
  });

  it('should validate the number of deferrals - negative number of deferrals', () => {
    const mockRequest = {
      numberOfDeferrals: '-10',
    };

    const validatorResult = requestPoolVal.numberOfDeferrals(mockRequest, 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfDeferrals');
    expect(validatorResult.numberOfDeferrals).to.be.instanceof(Array);
    expect(validatorResult.numberOfDeferrals[0]).to.be.an('object');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfDeferrals[0].summary).to.equal('Number of deferrals cannot be negative');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfDeferrals[0].details).to.equal('Number of deferrals cannot be negative');
  });

  it('should validate the number of deferrals - number of deferrals too high', () => {
    const mockRequest = {
      numberOfDeferrals: '120',
    };

    const validatorResult = requestPoolVal.numberOfDeferrals(mockRequest, 100);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('numberOfDeferrals');
    expect(validatorResult.numberOfDeferrals).to.be.instanceof(Array);
    expect(validatorResult.numberOfDeferrals[0]).to.be.an('object');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.numberOfDeferrals[0].summary).to.equal('Number of deferrals is too high');
    expect(validatorResult.numberOfDeferrals[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.numberOfDeferrals[0].details).to.equal('Enter the same  or less than the number available');
  });

  it('should validate the attendance date - happy path', () => {
    const mockRequest = {
      attendanceDate: '21/11/2030',
    };

    const validatorResult = requestPoolVal.validateDate(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the attendance date - in the past', () => {
    const mockRequest = {
      attendanceDate: '23/12/2022',
    };

    const validatorResult = requestPoolVal.validateDate(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceDate');
    expect(validatorResult.attendanceDate).to.be.instanceof(Array);
    expect(validatorResult.attendanceDate[0]).to.be.an('object');
    expect(validatorResult.attendanceDate[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.attendanceDate[0].summary).to.equal('Service start date must be in the future');
    expect(validatorResult.attendanceDate[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.attendanceDate[0].details).to.equal('Service start date must be in the future');
  });

  it('should validate the attendance date - missing date', () => {
    const mockRequest = {
      attendanceDate: '',
    };

    const validatorResult = requestPoolVal.validateDate(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('attendanceDate');
    expect(validatorResult.attendanceDate).to.be.instanceof(Array);
    expect(validatorResult.attendanceDate[0]).to.be.an('object');
    expect(validatorResult.attendanceDate[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.attendanceDate[0].summary).to.equal('Enter a new service start date for this pool');
    expect(validatorResult.attendanceDate[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.attendanceDate[0].details).to.equal('Enter a new service start date for this pool');
  });

  it('should validate the coroner pool postcode selected values - happy path', () => {
    const mockRequest = {
      CH1: '10',
      CH2: '20',
      CH3: '',
    };
    const liveDataMock = [
      {
        postCodePart: 'CH1',
        total: 20,
      },
      {
        postCodePart: 'CH2',
        total: 20,
      },
      {
        postCodePart: 'CH3',
        total: 10,
      },
    ];
    const postcodeAndNumbers = [];

    const validatorResult = requestPoolVal.coronerPoolPostcodes(mockRequest, liveDataMock, postcodeAndNumbers);

    expect(validatorResult).to.be.undefined;
  });

  it('should validate the coroner pool postcode selected values - over the limit single', () => {
    const mockRequest = {
      CH1: '30',
      CH2: '20',
      CH3: '',
    };
    const liveDataMock = [
      {
        postCodePart: 'CH1',
        total: 20,
      },
      {
        postCodePart: 'CH2',
        total: 20,
      },
      {
        postCodePart: 'CH3',
        total: 10,
      },
    ];
    const postcodeAndNumbers = [];

    const validatorResult = requestPoolVal.coronerPoolPostcodes(mockRequest, liveDataMock, postcodeAndNumbers, 0);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.CH1[0].summary)
      .to.equal('The number of citizens you can enter for postcode CH1 must be 20 or fewer');
    expect(validatorResult.CH1[0].details)
      .to.equal('The number of citizens you can enter for postcode CH1 must be 20 or fewer');
  });

  it('should validate the coroner pool postcode selected values - over the limit multiple', () => {
    const mockRequest = {
      CH1: '30',
      CH2: '30',
      CH3: '',
    };
    const liveDataMock = [
      {
        postCodePart: 'CH1',
        total: 20,
      },
      {
        postCodePart: 'CH2',
        total: 20,
      },
      {
        postCodePart: 'CH3',
        total: 10,
      },
    ];
    const postcodeAndNumbers = [];

    const validatorResult = requestPoolVal.coronerPoolPostcodes(mockRequest, liveDataMock, postcodeAndNumbers, 0);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.CH1[0].summary)
      .to.equal('The number of citizens you can enter for postcode CH1 must be 20 or fewer');
    expect(validatorResult.CH2[0].summary)
      .to.equal('The number of citizens you can enter for postcode CH2 must be 20 or fewer');
  });

  it('should validate the coroner pool postcode selected values - nothing selected', () => {
    const mockRequest = {
      CH1: '30',
      CH2: '30',
      CH3: '',
    };
    const liveDataMock = [
    ];
    const postcodeAndNumbers = [];

    const validatorResult = requestPoolVal.coronerPoolPostcodes(mockRequest, liveDataMock, postcodeAndNumbers, 0);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.postcodesList[0].summary)
      .to.equal('Please enter the amount of citizens you need from each postcode below');
    expect(validatorResult.postcodesList[0].summaryLink).to.equal('postcodesList');
  });

  it('should validate the coroner pool postcode selected values - max jurors reached', () => {
    const mockRequest = {
      CH1: '30',
      CH2: '30',
      CH3: '',
    };
    const liveDataMock = [
    ];
    const postcodeAndNumbers = [
      { postcode: 'CH1', numberToAdd: '200' },
      { postcode: 'CH2', numberToAdd: '31' },
    ];

    const validatorResult = requestPoolVal.coronerPoolPostcodes(mockRequest, liveDataMock, postcodeAndNumbers, 20);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.limitExceeded[0].summary)
      .to.equal('You cannot enter more than ' + (250 - 20) + ' citizens in total across all postcodes');
    expect(validatorResult.limitExceeded[0].summaryLink).to.equal('postcodesList');
  });

  it('should validate the court location or name and pool type values are present', () => {
    const mockRequest = {
      courtNameOrLocation: 'Test Location (100)',
      poolType: 'CRO',
    };

    const validatorResult = requestPoolVal.poolTypeAndCourtNameOrLocation(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should return an error when courtNameOrLocation is empty', () => {
    const mockRequest = {
      poolType: 'CRO',
    };

    const validatorResult = requestPoolVal.poolTypeAndCourtNameOrLocation(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('courtNameOrLocation');
    expect(validatorResult.courtNameOrLocation).to.be.instanceof(Array);
    expect(validatorResult.courtNameOrLocation).to.be.of.length(1);
    expect(validatorResult.courtNameOrLocation[0]).to.be.an('object');
    expect(validatorResult.courtNameOrLocation[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.courtNameOrLocation[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.courtNameOrLocation[0].summary).to.equal('Enter the name or location code for a court');
    expect(validatorResult.courtNameOrLocation[0].details).to.equal('Court name or location is missing');
  });

  it('should return an error when poolType is missing', () => {
    const mockRequest = {
      courtNameOrLocation: 'Test location (100)',
    };

    const validatorResult = requestPoolVal.poolTypeAndCourtNameOrLocation(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolType');
    expect(validatorResult.poolType).to.be.an.instanceof(Array);
    expect(validatorResult.poolType).to.be.of.length(1);
    expect(validatorResult.poolType[0]).to.be.an('object');
    expect(validatorResult.poolType[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolType[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolType[0].summary).to.equal('Pool type is missing');
    expect(validatorResult.poolType[0].details).to.equal('Select a pool type');
  });

  it('should return an error when poolType and courtNameOrLocation is empty', () => {
    const mockRequest = {};

    const validatorResult = requestPoolVal.poolTypeAndCourtNameOrLocation(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('courtNameOrLocation');
    expect(validatorResult.courtNameOrLocation).to.be.instanceof(Array);
    expect(validatorResult.courtNameOrLocation).to.be.of.length(1);
    expect(validatorResult.courtNameOrLocation[0]).to.be.an('object');
    expect(validatorResult.courtNameOrLocation[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.courtNameOrLocation[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.courtNameOrLocation[0].summary).to.equal('Enter the name or location code for a court');
    expect(validatorResult.courtNameOrLocation[0].details).to.equal('Court name or location is missing');
    expect(validatorResult).to.have.ownPropertyDescriptor('poolType');
    expect(validatorResult.poolType).to.be.an.instanceof(Array);
    expect(validatorResult.poolType).to.be.of.length(1);
    expect(validatorResult.poolType[0]).to.be.an('object');
    expect(validatorResult.poolType[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolType[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.poolType[0].summary).to.equal('Pool type is missing');
    expect(validatorResult.poolType[0].details).to.equal('Select a pool type');

  });

  it('should validate the coroner pool court and juror request', () => {
    const mockRequest = {
      courtNameOrLocation: 'Test location (100)',
      jurorsRequested: 30,
    };

    const validatorResult = requestPoolVal.coronerPoolSelectCourt(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should reject an invalid coroner pool court and juror request', () => {
    const mockRequest = {
      courtNameOrLocation: '',
      jurorsRequested: 29,
    };

    const validatorResult = requestPoolVal.coronerPoolSelectCourt(mockRequest);

    expect(validatorResult.courtNameOrLocation[0].summary).to.equal(
      'Enter the name or location code for a court',
    );
    expect(validatorResult.jurorsRequested[0].summary).to.equal(
      'The number of jurors you can request must be a number between 30 and 250',
    );
  });

  it('should accept the maximum coroner pool juror request', () => {
    const mockRequest = {
      courtNameOrLocation: 'Test location (100)',
      jurorsRequested: 250,
    };

    const validatorResult = requestPoolVal.coronerPoolSelectCourt(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should reject a coroner pool juror request above the maximum', () => {
    const mockRequest = {
      courtNameOrLocation: 'Test location (100)',
      jurorsRequested: 251,
    };

    const validatorResult = requestPoolVal.coronerPoolSelectCourt(mockRequest);

    expect(validatorResult.jurorsRequested[0].details).to.equal(
      'The number of jurors you can request must be a number between 30 and 250',
    );
  });

  it('should validate valid coroner pool requester details', () => {
    const mockRequest = {
      requesterName: 'A Requester',
      requesterEmail: 'requester@example.com',
      requesterPhone: '+44 1234 567890',
      requestedDate: '01/01/2999',
    };

    const validatorResult = requestPoolVal.coronerPoolDetails(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should require coroner pool requester details', () => {
    const mockRequest = {
      requesterName: '',
      requesterEmail: '',
      requesterPhone: '',
      requestedDate: '',
    };

    const validatorResult = requestPoolVal.coronerPoolDetails(mockRequest);

    expect(validatorResult.requesterName[0].summary).to.equal(
      'Enter the name of the person who requested the pool',
    );
    expect(validatorResult.requesterEmail[0].summary).to.equal(
      'Enter the email address for the person who requested the pool',
    );
    expect(validatorResult.requestedDate[0].summary).to.equal('Enter the date the pool was requested');
  });

  it('should reject invalid coroner pool requester contact details', () => {
    const mockRequest = {
      requesterName: 'a'.repeat(36),
      requesterEmail: 'not-an-email',
      requesterPhone: 'invalid',
      requestedDate: '01/01/2999',
    };

    const validatorResult = requestPoolVal.coronerPoolDetails(mockRequest);

    expect(validatorResult.requesterName[0].summary).to.equal(
      'The name cannot be longer than 35 characters',
    );
    expect(validatorResult.requesterEmail[0].summary).to.equal(
      'Enter a valid email address for the person who requested the pool',
    );
    expect(validatorResult.requesterPhone[0].summary).to.equal(
      'Enter a valid phone number for the person who requested the pool',
    );
  });

  it('should reject an invalid coroner pool requested date', () => {
    const mockRequest = {
      requesterName: 'A Requester',
      requesterEmail: 'requester@example.com',
      requesterPhone: '',
      requestedDate: 'not-a-date',
    };

    const validatorResult = requestPoolVal.coronerPoolDetails(mockRequest);

    expect(validatorResult.requestedDate[0].summary).to.equal(
      'Enter a valid requested date for this pool - DD/MM/YYYY',
    );
  });

  it('should reject a coroner pool requested date in the past', () => {
    const mockRequest = {
      requesterName: 'A Requester',
      requesterEmail: 'requester@example.com',
      requesterPhone: '',
      requestedDate: '01/01/2020',
    };

    const validatorResult = requestPoolVal.coronerPoolDetails(mockRequest);

    expect(validatorResult.requestedDate[0].summary).to.equal('Requested date must be in the future');
  });
});
