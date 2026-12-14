(function() {
  'use strict';

  const _ = require('lodash');
  const moment = require('moment');
  const isBureauUser = require('../../components/auth/user-type').isBureauUser;
  const paperReplyObj = require('../../objects/paper-reply').paperReplyObject;
  const responseDetailObj = require('../../objects/response-detail').object;
  const excusalObj = require('../../objects/excusal-mod').excusalObject;
  const deferralObj = require('../../objects/deferral-mod').deferralObject;
  const preferredDatesObj = require('../../objects/deferral-preferred-dates').preferredDatesObj;
  const deferralPoolsObj = require('../../objects/deferral-available-pools').object;
  const validate = require('validate.js');
  const filters = require('../../components/filters');
  const dateFilter = require('../../components/filters').dateFilter;
  const modUtils = require('../../lib/mod-utils');
  const opticReferenceObj = require('../../objects/juror-record').opticReferenceObject;
  const opticReferenceValidator = require('../../config/validation/optic-reference');
  const deferralJurorValidator = require('../../config/validation/joi-validators/deferral-juror');
  const deferralDatePickerValidator = require('../../config/validation/date-picker').deferralDatePicker;
  const { deferralDateAndReason: otherDeferralDateValidater } = require(
    '../../config/validation/joi-validators/deferral-mod',
  );
  const excusalValidator = require('../../config/validation/joi-validators/excusal-mod');
  const courtLocationsFromPostcodeObj = require('../../objects/court-location').courtLocationsFromPostcodeObj;
  const { systemCodesDAO } = require('../../objects/administration');
  const { flowLetterPost, flowLetterGet } = require('../../lib/flowLetter');
  const { getEligibilityDetails } = require('./paper-reply/paper-reply.controller.js');
  const { isManager } = require('../../components/auth/user-type');

  const dateHint = 'Use dd/mm/yyyy format. For example, 31/01/2024.';

  module.exports.getDeferralDates = (app) => async (req, res) => {
    const tmpErrors = _.clone(req.session.errors);
    const routeParameters = {
      id: req.params['id'],
      type: req.params['type'],
    };
    const datesEntered = {
      firstChoiceDate: '',
      secondChoiceDate: '',
      thirdChoiceDate: '',
    };
    const errorsToDisplay = {
      firstError: '',
      secondError: '',
      thirdError: '',
    }
    let cancelUrl;
    let processUrl;
    let backLinkUrl;

    delete req.session.errors;
    delete req.session.formFields;

    let enteredDates = req.session.deferralDatesEntered;

    delete req.session.deferralDatesEntered;

    if (typeof enteredDates !== 'undefined') {
      datesEntered.firstChoiceDate = enteredDates[0];
      datesEntered.secondChoiceDate = enteredDates[1];
      datesEntered.thirdChoiceDate = enteredDates[2];
    }

    // determine start date of juror and ensure user cannot enter before that
    if (req.session.replyDetails.jurorStartDate) {
      const _date = new Date(req.session.replyDetails.jurorStartDate.split('/').reverse());

      req.session.minDate = _date;
      req.session.maxDate = new Date(moment(_date).add(12, 'M'));
    }

    processUrl = app.namedRoutes.build('process-deferral-dates.post', routeParameters);

    if (req.params['type'] === 'paper') {
      cancelUrl = app.namedRoutes.build('response.paper.details.get', routeParameters);
    } else {
      cancelUrl = app.namedRoutes.build('response.detail.get', routeParameters);
    }

    backLinkUrl = app.namedRoutes.build('process-reply.get', routeParameters);

    // Get preferred dates from backend if digital
    if (routeParameters.type === 'digital') {
      try {
        const digitalDates = await preferredDatesObj.get(
          req,
          req.params['id'],
        );

        app.logger.info('Retrieved preferred deferral dates: ', {
          auth: req.session.authentication,
          data: digitalDates,
        });
        // if there are deferral dates selected on digital reply, move straight to select pool screen
        if (digitalDates.length !== 0){
          processUrl = app.namedRoutes.build('process-deferral.get', routeParameters);
          req.session.deferralDates = digitalDates;
          req.session.otherDateSearch = 'false';
          return res.redirect(processUrl);
        }
      } catch (err){
        app.logger.crit('Failed to retrive preferred deferral dates: ', {
          auth: req.session.authentication,
          error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
        });
        return res.render('_errors/generic', { err });
      }
    }

    let errorCount = 0;

    if (typeof tmpErrors !== 'undefined') {
      if (typeof tmpErrors.deferredToDate1 !== 'undefined' && tmpErrors.deferredToDate1 !== null){
        errorsToDisplay.firstError = tmpErrors.deferredToDate1[0].summary;
        errorCount++;
      }
      if (typeof tmpErrors.deferredToDate2 !== 'undefined' && tmpErrors.deferredToDate2 !== null){
        errorsToDisplay.secondError = tmpErrors.deferredToDate2[0].summary;
        errorCount++;
      }
      if (typeof tmpErrors.deferredToDate3 !== 'undefined' && tmpErrors.deferredToDate3 !== null){
        errorsToDisplay.thirdError = tmpErrors.deferredToDate3[0].summary;
        errorCount++;
      }
    }

    return res.render('summons-management/deferral-dates', {
      jurorNumber: req.params['id'],
      jurorDetails: req.session.jurorDetails,
      minDate: dateFilter(moment(req.session.minDate).add(1, 'days'), null, 'DD/MM/YYYY'),
      maxDate: !isManager(req) ? dateFilter(moment(req.session.maxDate).subtract(1, 'days'), null, 'DD/MM/YYYY') : null,
      cancelUrl,
      backLinkUrl,
      processUrl,
      datesEntered,
      errorsToDisplay,
      dateHint,
      errors: {
        title: 'Please check the form',
        count: errorCount,
        items: tmpErrors,
      },
    });
  };

  module.exports.postDeferralDates = (app) => (req, res) => {
    // validate if we have at least one date, and if so then on to getDeferral
    const deferralDatesSelected = []
    const tmpErrors = {
      deferredToDate1: null,
      deferredToDate2: null,
      deferredToDate3: null,
    };
    const deferralDates = [];
    const routeParameters = {
      id: req.params['id'],
      type: req.params['type'],
    };
    let minDate;
    let maxDate;

    delete req.session.errors;
    delete req.session.formFields;


    if (req.body.deferredToDate1 === '' && req.body.deferredToDate2 === '' && req.body.deferredToDate3 === '') {
      req.session.errors = {
        deferredToDate1: [{
          summary: 'Enter at least one preferred start date for this juror',
          details: 'Enter at least one preferred start date for this juror',
        }],
      };
      return res.redirect(app.namedRoutes.build('process-deferral-dates.get', routeParameters));
    }

    deferralDatesSelected.push(req.body.deferredToDate1);
    deferralDatesSelected.push(req.body.deferredToDate2);
    deferralDatesSelected.push(req.body.deferredToDate3);

    minDate = new Date(req.session.minDate);
    maxDate = new Date(req.session.maxDate);

    //Determine non-empty dates, validate these, if valid add to deferralDates array, if not show error
    if (req.body.deferredToDate1 !== ''){
      let validatorResult =
          validate({dateToCheck: req.body.deferredToDate1}, deferralDatePickerValidator(minDate, maxDate, isManager(req)));

      if (typeof validatorResult !== 'undefined') {
        tmpErrors.deferredToDate1 = validatorResult.dateToCheck;
      } else {
        deferralDates.push(createDeferralDate(req.body.deferredToDate1));
      }
    }

    if (req.body.deferredToDate2 !== ''){
      let validatorResult =
          validate({dateToCheck: req.body.deferredToDate2}, deferralDatePickerValidator(minDate, maxDate, isManager(req)));

      if (typeof validatorResult !== 'undefined') {
        tmpErrors.deferredToDate2 = validatorResult.dateToCheck;
      } else {
        deferralDates.push(createDeferralDate(req.body.deferredToDate2));
      }
    }

    if (req.body.deferredToDate3 !== ''){
      let validatorResult =
          validate({dateToCheck: req.body.deferredToDate3}, deferralDatePickerValidator(minDate, maxDate, isManager(req)));

      if (typeof validatorResult !== 'undefined') {
        tmpErrors.deferredToDate3 = validatorResult.dateToCheck;
      } else {
        deferralDates.push(createDeferralDate(req.body.deferredToDate3));
      }
    }


    req.session.deferralDatesEntered = deferralDatesSelected;

    req.session.deferralDates = deferralDates;

    if (tmpErrors.deferredToDate1 !== null || tmpErrors.deferredToDate2 !== null
      || tmpErrors.deferredToDate3 !== null) {
      req.session.errors = tmpErrors;
      return res.redirect(app.namedRoutes.build('process-deferral-dates.get', routeParameters));
    }

    // save the dates for next screen
    req.session.minDate = new Date(minDate);
    req.session.maxDate = new Date(maxDate);

    req.session.otherDateSearch = 'false';

    // redirect to deferral get
    return res.redirect(app.namedRoutes.build('process-deferral.get', routeParameters));
  };


  module.exports.getDeferral = (app) => async (req, res) =>{
    const tmpErrors = _.clone(req.session.errors);
    const routeParameters = {
      id: req.params['id'],
      type: req.params['type'],
    };
    const tmpFields = !!req.session.formFields ? req.session.formFields : {};
    let cancelUrl;
    let postBody = {};
    let backLinkUrl;
    let processUrl;
    let defaultDate = new Date();

    // get the available pools for these dates
    postBody.deferralDates = req.session.deferralDates;

    let poolOptions;
    try {
      poolOptions = await deferralPoolsObj.post(
        req,
        postBody,
        req.params['id'],
      );
    } catch (err) {
      app.logger.crit('Failed to fetch pool options: ', {
        auth: req.session.authentication,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
      return res.redirect(app.namedRoutes.build('process-deferral-dates.get', routeParameters));
    }

    app.logger.info('Fetch pool options:  ', {
      auth: req.session.authentication,
      data: postBody,
      response: poolOptions,
    });

    let excusalCodes;
    try {
      excusalCodes = await systemCodesDAO.get(req, 'EXCUSAL_AND_DEFERRAL');
    } catch (err) {
      app.logger.crit('Failed to retrive excusal codes: ', {
        auth: req.session.authentication,
      });

      return res.render('_errors/generic', { err });
    }

    app.logger.info('Retrieved excusal codes: ', {
      auth: req.session.authentication,
      data: excusalCodes,
    });

    let trimmedReasons = excusalCodes.filter((reasonObj) => {
      return reasonObj.code !== 'D'
          && reasonObj.code !== 'P';
    });

    delete req.session.errors;
    delete req.session.formFields;
    delete req.session.deferralReasons;

    if (req.params['type'] === 'paper') {
      cancelUrl = app.namedRoutes.build('response.paper.details.get', routeParameters);
      backLinkUrl = app.namedRoutes.build('process-deferral-dates.get', routeParameters);
    } else {
      cancelUrl = app.namedRoutes.build('response.detail.get', routeParameters);
      backLinkUrl = app.namedRoutes.build('response.detail.get', routeParameters);
    }
    processUrl = app.namedRoutes.build('process-deferral.post', routeParameters);

    let deferralSelectedReason = !!req.session.deferralSelectedReason
        ? req.session.deferralSelectedReason : ''
      , noPools = 'false';

    delete req.session.deferralSelectedReason;

    req.session.deferralReasons = trimmedReasons;

    //If searching for singular other date
    if (req.session.otherDateSearch === 'true'){
      if (req.params['type'] === 'paper') {
        backLinkUrl = app.namedRoutes.build('process-deferral.get', routeParameters);
      } else {
        backLinkUrl = app.namedRoutes.build('process-deferral-dates.get', routeParameters);
      }

      if (poolOptions.deferralPoolsSummary.length !== 0
        && poolOptions.deferralPoolsSummary[0].deferralOptions[0].poolNumber === null
        && tmpFields.deferralOption === 'otherDate') {
        // we have a date with no pools
        noPools = 'true';
        req.session.otherDateSearch = 'false';
      }
    }

    return res.render('summons-management/deferral', {
      jurorNumber: routeParameters.id,
      type: routeParameters.type,
      deferralReasons: trimmedReasons,
      jurorDetails: req.session.jurorDetails,
      cancelUrl,
      backLinkUrl,
      defaultDate,
      processUrl,
      noPools,
      deferralPoolsSummary: poolOptions.deferralPoolsSummary,
      deferralSelectedReason,
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
      minDate: dateFilter(moment(req.session.minDate).add(1, 'days'), null, 'DD/MM/YYYY'),
      maxDate: !isManager(req) ? dateFilter(moment(req.session.maxDate).subtract(1, 'days'), null, 'DD/MM/YYYY') : null,
      dateHint,
      deferralSelections: tmpFields,
      otherDateSearch: req.session.otherDateSearch,
    });
  };


  module.exports.postDeferral = (app) => async (req, res) => {
    let validatorResult;
    let data = {};
    let deferralDates = [];
    let optionSelected = [];
    const replyMethod = req.params['type'];
    const routeParameters = {
      id: req.params['id'],
      type: req.params['type'],
    };
    const sentToDeferral = req.body.sendToDeferralMaintence ? req.body.sendToDeferralMaintence : null;

    // if other date selected, redirect to get pool options using only this date.
    if (req.body.deferralOption === 'otherDate' && sentToDeferral === null) {

      validatorResult = otherDeferralDateValidater(
        { deferralDate: req.body.deferralDate, deferralReason: req.body.deferralReason },
        req.session.minDate,
        req.session.maxDate,
        isManager(req),
      );

      if (typeof validatorResult !== 'undefined') {
        req.session.errors = validatorResult;
        req.session.deferralSelectedReason = req.body.deferralReason;
        req.session.formFields = req.body;
        return res.redirect(app.namedRoutes.build('process-deferral.get', routeParameters));
      }
      deferralDates.push(createDeferralDate(req.body.deferralDate));
      req.session.deferralDates = deferralDates;
      req.session.deferralSelectedReason = req.body.deferralReason;
      req.session.formFields = req.body;
      req.session.otherDateSearch = 'true';

      return res.redirect(app.namedRoutes.build('process-deferral.get', routeParameters));
    }

    if (req.body.allowLongDeferral !== "true") {
      validatorResult = deferralJurorValidator(req.body);

      if (typeof validatorResult !== 'undefined' && sentToDeferral === null) {
        req.session.errors = validatorResult;
        req.session.deferralSelectedReason = req.body.deferralReason;
        req.session.formFields = req.body;
        return res.redirect(app.namedRoutes.build('process-deferral.get', routeParameters));
      }

      if (sentToDeferral !== null){
        data.deferralDate = dateFilter(new Date(req.session.deferralDates[0]), null, 'yyyy-MM-DD');  // we should always get date
        data.deferralReason = req.body.deferralReason;
      } else {
        optionSelected = req.body.deferralOption.split('_');
        data.deferralDate = dateFilter(new Date(optionSelected[0]), null, 'yyyy-MM-DD');  // we should always get date
        data.poolNumber = optionSelected[1] ? optionSelected[1] : null;
        data.deferralReason = req.body.deferralReason;
      }
    } else {
      data = req.body;
    }

    if (isManager(req) && req.body.allowLongDeferral !== "true") {
      const pastMaxDate = moment(data.deferralDate).isAfter(moment(req.session.maxDate))
      if (pastMaxDate) {
        app.logger.info('Showing confirm long deferral page for juror', {
          auth: req.session.authentication,
          data: {
            routeParameters,
            deferralReason: data.deferralReason,
            deferralDate: data.deferralDate,
          },
        });

        return res.render('juror-management/juror-record/confirm-long-deferral.njk', {
          bodyData: data,
          postUrl: app.namedRoutes.build('process-deferral.post', routeParameters),
          cancelUrl: app.namedRoutes.build('process-deferral.get', routeParameters),
        });
      }
    }

    data.replyMethod = replyMethod ? replyMethod: routeParameters.type;
    req.session.deferralReason = req.body.deferralReason;

    let response;
    try {
      response = await deferralObj.post(
        req,
        routeParameters.id,
        data.poolNumber,
        data.deferralDate,
        data.deferralReason,
        data.replyMethod,
      );
    } catch (err) {
      if (err.statusCode === 422) {
        switch (err.error?.code) {
          case 'CANNOT_DEFER_TO_EXISTING_POOL':      
            req.session.errors = modUtils.makeManualError('deferralDateSelection', 'You cannot defer into the juror\'s existing pool - please select a different pool or date');
            break;
          case 'JUROR_DATE_OF_BIRTH_REQUIRED':
            req.session.errors = modUtils.makeManualError('deferralDateSelection', 'You cannot defer a juror without a date of birth - please add date of birth to the juror record');
            break;
          default:
            app.logger.crit('Failed to process Deferral: ', {
              auth: req.session.authentication,
              data: req.body,
              error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
            });
            req.session.errors = modUtils.makeManualError('deferralDateSelection', 'Something went wrong when trying to defer the juror');
        }
        
        req.session.formFields = req.body;
        return res.redirect(app.namedRoutes.build('process-deferral.get', routeParameters));
      }

      app.logger.crit('Failed to process Deferral: ', {
        auth: req.session.authentication,
        data: req.body,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });

      return res.render('_errors/generic', { err });
    }

    if (response?.ageDisqualified?.length > 0) {
      return res.redirect(app.namedRoutes.build('process-deferral.ineligible-age.get', {
        id: routeParameters.id,
        type: routeParameters.type,
        deferralDate: data.deferralDate,
      }));
    }

    let codeMessage = (code) => req.session.deferralReasons.filter((el) => el.code === code)[0].description;
    let deferralMessage = 'Deferral granted (' + codeMessage(req.body.deferralReason).toLowerCase() + ')';

    req.session.responseWasActioned = {
      jurorDetails: req.session.replyDetails,
      type: deferralMessage,
    };

    app.logger.info('Deferral processed: ', {
      auth: req.session.authentication,
      data: req.body,
    });

    delete req.session.deferralDates;
    delete req.session.minDate;
    delete req.session.maxDate;
    delete req.session.otherDateSearch;
    delete req.session.deferralDatesEntered;
    delete req.session.deferralReasons;

    if (req.session.receivingCourtLocCode) {
      req.session.locCode = _.clone(req.session.receivingCourtLocCode);
    }
    delete req.session.receivingCourtLocCode;

    if (res.locals.isCourtUser) {
      return res.redirect(app.namedRoutes.build('process-deferral.letter.get', routeParameters));
    }

    if (routeParameters.type === 'paper') {
      return res.redirect(app.namedRoutes.build('response.paper.details.get', routeParameters));
    }
    return res.redirect(app.namedRoutes.build('response.detail.get', routeParameters));
  };

  module.exports.getDeferralIneligibleAge = (app) => async (req, res) => {
    const { id, type, deferralDate } = req.params;

    let jurorDetails;
    try {
      jurorDetails = type === 'paper'
        ? await paperReplyObj.get(req, id)
        : await responseDetailObj.get(req, id);
    } catch (err) {
      app.logger.crit('Failed to retrieve juror response details for ineligible age page: ', {
        auth: req.session.authentication,
        data: {
          id,
          type,
        },
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });
      return res.render('_errors/generic', { err });
    }

    let dateOfBirth = jurorDetails.newDateOfBirth ?? jurorDetails.dateOfBirth;
    if (type === 'paper') {
      dateOfBirth = dateFilter((jurorDetails.data.newDateOfBirth ?? jurorDetails.data.dateOfBirth), 'yyyy-MM-DD', 'DD/MM/YYYY');
    }

    return res.render('juror-management/_common/ineligible-age.njk', {
      cancelUrl: app.namedRoutes.build('process-deferral.get', {
        id,
        type,
      }),
      postUrl: app.namedRoutes.build('process-disqualify.post', {
        id,
        type,
      }),
      newServiceStartDate: dateFilter(deferralDate, 'yyyy-MM-DD', 'DD/MM/YYYY'),
      dob: dateOfBirth,
      yearsOld: moment(deferralDate, 'yyyy-MM-DD').diff(moment(dateOfBirth, 'DD/MM/YYYY'), 'years'),
    });
  };

  module.exports.getDeferralLetter = (app) => (req, res) => {
    return flowLetterGet(req, res, {
      serviceTitle: 'send letter',
      pageIdentifier: 'process - what to do',
      currentApp: 'Summons replies',
      letterMessage: 'a deferral granted',
      letterType: 'deferral-granted',
      postUrl: app.namedRoutes.build('process-deferral.letter.post', {
        id: req.params.id,
        type: req.params.type,
      }),
      cancelUrl: app.namedRoutes.build('inbox.todo.get'),
    });
  };

  module.exports.postDeferralLetter = (app) => (req, res) => {
    return flowLetterPost(req, res, {
      errorRoute: app.namedRoutes.build('process-deferral.letter.get', {
        id: req.params.id,
        type: req.params.type,
      }),
      pageIdentifier: 'process - what to do',
      serviceTitle: 'send letter',
      currentApp: 'Summons replies',
      completeRoute: app.namedRoutes.build('inbox.todo.get'),
    });
  };

  module.exports.getExcusal = (app) => async (req, res) => {
    const { id, type } = req.params;
    const tmpErrors = _.clone(req.session.errors);
    const tmpFields = req.session.formFields;

    const processUrl = app.namedRoutes.build('process-excusal.post', { id, type });
    const backLinkUrl = {
      built: true,
      url: app.namedRoutes.build('process-reply.get', { id, type }),
    };
    
    let cancelUrl;

    if (type === 'paper') {
      cancelUrl = app.namedRoutes.build('response.paper.details.get', { id, type });
    } else {
      cancelUrl = app.namedRoutes.build('response.detail.get', { id, type });
    }

    try {
      const data = await systemCodesDAO.get(req, 'EXCUSAL_AND_DEFERRAL');

      app.logger.info('Retrieved excusal codes: ', {
        auth: req.session.authentication,
        jurorNumber: id,
        type,
      });

      delete req.session.errors;
      delete req.session.formFields;

      req.session.excusalReasons = data;

      return res.render('summons-management/excusal', {
        processUrl: processUrl,
        cancelUrl: cancelUrl,
        backLinkUrl: backLinkUrl,
        excusalDetails: tmpFields,
        excusalReasons: data,
        errors: {
          title: 'Please check the form',
          count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
          items: tmpErrors,
        },
      });
    } catch (err) {
      app.logger.crit('Failed to retrive excusal: ', {
        auth: req.session.authentication,
        jurorNumber: id,
        type,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });

      return res.redirect(app.namedRoutes.build('process-reply.get', { id, type }));
    }
  };

  module.exports.getExcusalAddress = (app) => async (req, res) => {
    const { id, type } = req.params;
    const tmpErrors = _.clone(req.session.errors);
    const tmpFields = req.session.formFields;

    const processUrl = app.namedRoutes.build('process-excusal.post', { id, type });
    const backLinkUrl = {
      built: true,
      url: app.namedRoutes.build('process-excusal.get', { id, type }),
    };
    
    let cancelUrl;

    if (type === 'paper') {
      cancelUrl = app.namedRoutes.build('response.paper.details.get', { id, type });
    } else {
      cancelUrl = app.namedRoutes.build('response.detail.get', { id, type });
    }

    const addressDetails = req.session[`excusalRefusal-${id}`]?.addressDetails || {};
    const excusalCode = req.session[`excusalRefusal-${id}`]?.excusalCode;

    return res.render('summons-management/process-reply/excusal-refusal-address', {
      processUrl,
      cancelUrl,
      backLinkUrl,
      addressDetails,
      excusalCode,
    });
  };

  module.exports.postExcusal = (app) => async (req, res) => {
    const { id, type } = req.params;

    delete req.session[`excusalRefusal-${id}`];

    const validatorResult = excusalValidator(req.body);
    if (typeof validatorResult !== 'undefined') {
      req.session.errors = validatorResult;
      req.session.formFields = req.body;
      return res.redirect(app.namedRoutes.build('process-excusal.get', { id, type }));
    }
    if (req.body.excusalDecision === 'REFUSE') {
      try {
        const response = type === 'paper' ? (await paperReplyObj.get(req, id)).data : (await responseDetailObj.get(req, id));
        const addressDetails = type === 'paper' ? resolveJurorAddress(response) : getDigitalAddressDetails(response);

        if (addressDetails.changed && !req.body.useSummonsAddress) {
          req.session[`excusalRefusal-${id}`] = {
            addressDetails,
            excusalCode: req.body.excusalCode,
          }
          return res.redirect(app.namedRoutes.build('process-excusal.address.get', { id, type }));
        }

      } catch (err) {
        app.logger.crit('Failed to fetch response details when selecting excusal refusal address: ', {
          auth: req.session.authentication,
          data: { id },
          error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
        });

        return res.redirect(app.namedRoutes.build('homepage.get'));
      } 
    }

    try {
      await excusalObj.put(
        req,
        req.body,
        id,
        type,
      );

      const codeMessage = (code) => req.session.excusalReasons.filter((el) => el.code === code)[0].description;
      const reason = {
        REFUSE: 'Excusal refused (' + codeMessage(req.body.excusalCode).toLowerCase() + ')',
        GRANT: 'Excusal granted (' + codeMessage(req.body.excusalCode).toLowerCase() + ')',
      };

      req.session.responseWasActioned = {
        jurorDetails: req.session.replyDetails,
        type: reason[req.body.excusalDecision],
      };

      app.logger.info('Excusal processed: ', {
        auth: req.session.authentication,
        data: req.body,
      });

      delete req.session.excusalReasons;

      if (res.locals.isCourtUser) {
        return res.redirect(app.namedRoutes.build('process-excusal.letter.get', {
          id,
          type,
          letter: req.body.excusalDecision.toLowerCase(),
        }));
      }

      if (type === 'paper') {
        return res.redirect(app.namedRoutes.build('response.paper.details.get', { id, type }));
      }

      return res.redirect(app.namedRoutes.build('response.detail.get', { id, type }));
    } catch (err) {
      app.logger.crit('Failed to process excusal: ', {
        auth: req.session.authentication,
        data: req.body,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });

      req.session.errors = {
        summary: [],
      };

      if (err.error?.message) {
        req.session.errors.summary.push(err.error?.message);
      } else {
        req.session.errors.summary.push('Something went wrong when trying to process this summons');
      }

      return res.redirect(app.namedRoutes.build('process-excusal.get', { id, type }));
    }
  };

  module.exports.getExcusalLetter = (app) => (req, res) => {
    const letterType = req.params.letter === 'grant' ? 'granted' : 'refused';

    return flowLetterGet(req, res, {
      serviceTitle: 'send letter',
      pageIdentifier: 'process - what to do',
      currentApp: 'Summons replies',
      letterMessage: `an excusal ${letterType} `,
      letterType: `excusal-${letterType}`,
      postUrl: app.namedRoutes.build('process-excusal.letter.post', {
        id: req.params.id,
        type: req.params.type,
        letter: req.params.letter,
      }),
      cancelUrl: app.namedRoutes.build('inbox.todo.get'),
    });
  };

  module.exports.postExcusalLetter = (app) => (req, res) => {
    return flowLetterPost(req, res, {
      errorRoute: app.namedRoutes.build('process-excusal.letter.get', {
        id: req.params.id,
        type: req.params.type,
        letter: req.params.letter.toLowerCase(),
      }),
      pageIdentifier: 'process - what to do',
      serviceTitle: 'send letter',
      currentApp: 'Summons replies',
      completeRoute: app.namedRoutes.build('inbox.todo.get'),
    });
  };

  module.exports.getPaperResponseDetails = (app) => async (req, res) => {
    const { id } = req.params;

    let response;
    try {
      response = await Promise.all([
        paperReplyObj.get(req, id),
        systemCodesDAO.get(req, 'REASONABLE_ADJUSTMENTS'),
      ]);
    } catch (err) {
      app.logger.crit('Failed to fetch the paper response: ', {
        auth: req.session.authentication,
        data: { id },
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });

      return res.redirect(app.namedRoutes.build('homepage.get'));
    }

    const responseClone = _.clone(response[0].data);
    const nameDetails = resolveJurorName(responseClone);
    const addressDetails = resolveJurorAddress(responseClone);
    const thirdPartyDetails = resolveThirdParty(responseClone.thirdParty);

    delete req.session.jurorDetails;
    delete req.session.jurorName;
    delete req.session.specialNeeds;
    delete req.session[`catchmentWarning-${id}`];
    delete req.session[`reassignExcusalPayload-${req.params.id}`];
    delete req.session[`summonsUpdate-${id}`];
    delete req.session[`excusalRefusal-${id}`];

    const jurorDetails = {
      name: nameDetails,
      phone: {
        current: responseClone.primaryPhone,
      },
      altPhone: {
        current: responseClone.secondaryPhone,
      },
      email: resolveJurorEmail(responseClone),
      dateOfBirth: resolveJurorDob(responseClone),
      poolNumber: responseClone.poolNumber,
      replyType: 'paper',
    };

    req.session.jurorDetails = jurorDetails;

    responseClone.jurorDetailsComplete = isComplete({
      name: nameDetails.currentName,
      address: { addressLineOne: responseClone.addressLineOne, addressTown: responseClone.addressTown, addressPostcode: responseClone.addressPostcode },
      dob: responseClone.dateOfBirth,
    });

    responseClone.thirdPartyComplete = thirdPartyDetails.isThirdParty ? isComplete({
      relationship: thirdPartyDetails.relationship,
      reason: thirdPartyDetails.reason,
    }) : true;

    req.session.jurorName = nameDetails.currentName;
    req.session.specialNeeds = responseClone.specialNeeds;

    responseClone.eligibilityComplete = isEligibilityComplete(responseClone.eligibility);

    responseClone.cjsEmployments = response[0].data.cjsEmployment;

    if (responseClone.specialNeeds) {
      responseClone.specialNeeds[0].assistanceType =
        modUtils.reasonsArrToObj(response[1])[responseClone.specialNeeds[0].assistanceType];

      jurorDetails.specialNeeds = responseClone.specialNeeds;
    }

    responseClone.phoneLogs = responseClone.contactLog;
    delete responseClone.contactLog;

    const eligibilityDetails = {
      residency: responseClone.eligibility.livedConsecutive,
      residencyDetails: responseClone.eligibility.livedConsecutiveDetails,
      mentalHealthAct: responseClone.eligibility.mentalHealthAct,
      mentalHealthActDetails: responseClone.eligibility.mentalHealthActDetails,
      mentalHealthCapacity: responseClone.eligibility.mentalHealthCapacity,
      bail: responseClone.eligibility.onBail,
      bailDetails: responseClone.eligibility.onBailDetails,
      convictions: responseClone.eligibility.convicted,
      convictionsDetails: responseClone.eligibility.convictedDetails,
    };

    eligibilityDetails.eligible = (
      response[0].data.eligibility.livedConsecutive &&
      (!response[0].data.eligibility.mentalHealthAct && response[0].data.eligibility.mentalHealthAct !== null) &&
      (!response[0].data.eligibility.mentalHealthCapacity &&
        response[0].data.eligibility.mentalHealthCapacity !== null) &&
      (!response[0].data.eligibility.onBail && response[0].data.eligibility.onBail !== null) &&
      (!response[0].data.eligibility.convicted && response[0].data.eligibility.convicted !== null)
    );

    // calculate whether or not a left side nav will have a blue tick
    const importantNavItems = {
      jurorDetails: (
        nameDetails.changed ||
        addressDetails.changed ||
        addressDetails.currentAddress?.includes('mod-reply-section__required') ||
        thirdPartyDetails.isThirdParty ||
        jurorDetails.dateOfBirth.ageIneligible === true
      ),
      eligibility: (
        !eligibilityDetails.eligible &&
        !jurorDetails.dateOfBirth.ageIneligible &&
        thirdPartyDetails.reason !== 'Deceased'
      ),
      deferralExcusal: (
        (responseClone.deferral || responseClone.excusal) &&
        thirdPartyDetails.reason !== 'Deceased' &&
        jurorDetails.dateOfBirth.ageIneligible === false
      ),
      cjsEmployment: (
        (responseClone.cjsEmployment && responseClone.cjsEmployment.length > 0) &&
        thirdPartyDetails.reason !== 'Deceased' &&
        jurorDetails.dateOfBirth.ageIneligible === false
      ),
      adjustments: (
        (responseClone.specialNeeds && responseClone.specialNeeds.length > 0) &&
        thirdPartyDetails.reason !== 'Deceased' &&
        jurorDetails.dateOfBirth.ageIneligible === false
      ),
      signature: (
        !response[0].data.signed &&
        !jurorDetails.dateOfBirth.ageIneligible &&
        !jurorDetails.dateOfBirth.ageIneligible
      ),
    };

    responseClone.isLateSummons = responseClone.processingStatus != "Closed" && modUtils.isLateSummons(responseClone.serviceStartDate);
    responseClone.completedAt = responseClone.completedAt;

    req.session.replyDetails = {};
    req.session.replyDetails.jurorNumber = response[0].data.jurorNumber;
    req.session.replyDetails.jurorName = nameDetails.headerNameRender;
    req.session.replyDetails.jurorStartDate = response[0].data.serviceStartDate;
    req.session.replyDetails.isLateSummons = responseClone.isLateSummons;

    // we need to store the location code because we need it to be able to visit the juror record page
    req.session.locCode = modUtils.getCurrentActiveCourt(req, {
      poolNumber: responseClone.poolNumber,
      currentOwner: responseClone.currentOwner,
    });

    responseClone.statusRender = response[0].data.jurorStatus;

    try {
      const opticReference = await opticReferenceObj.get(
        req,
        id,
        jurorDetails.poolNumber,
      );

      return getOpticReferenceSuccess(app)(req, res)({
        responseClone,
        nameDetails,
        addressDetails,
        jurorDetails,
        eligibilityDetails,
        importantNavItems,
        thirdPartyDetails,
        opticReference,
        processingStatusDisp: resolveProcessingStatusDisplay(responseClone.processingStatus),
      });
    } catch (err) {
      return getOpticReferenceError(app)(req, res)(err);
    }
  };

  const getOpticReferenceSuccess = (app) => (req, res) => async (data) => {
    const { id, type } = req.params;
    app.logger.info('Fetched the optic reference for the juror if available: ', {
      auth: req.session.authentication,
      data: {
        jurorNumber: id,
        opticReference: data.opticReference,
      },
    });

    if (data.responseClone.processingStatus === 'Closed') {
      data.processedBannerMessage = modUtils.resolveProcessedBannerMessage(data.responseClone.jurorStatus, {
        isExcusal: data.responseClone.excusal,
        isDeceased: data.responseClone.excusalReason === 'D',
      });
    }

    const postcode = modUtils.splitPostCode(data.responseClone.addressPostcode);

    if (data.addressDetails.changed &&
      (data.responseClone.existingAddressPostcode !== data.responseClone.addressPostcode &&
        data.responseClone.processingStatus !== 'Closed')) {


          try {
            const catchmentResponse = await courtLocationsFromPostcodeObj.get(req, postcode);

            app.logger.info('Fetched the courts for new address: ', {
              auth: req.session.authentication,
              data: {
                catchmentResponse,
              },
            });

            req.session[`catchmentWarning-${id}`] = resolveCatchmentResponse(catchmentResponse,
              req.session.locCode);

            return res.render('response/detail', {
              method: type || 'digital',
              displayActionsButtonMenu: true,
              replyType: resolveReplyType(data.responseClone),
              response: data.responseClone,
              nameDetails: data.nameDetails,
              addressDetails: data.addressDetails,
              eligibilityDetails: data.eligibilityDetails,
              jurorDetails: data.jurorDetails,
              importantNavItems: data.importantNavItems,
              processingStatusDisp: data.processingStatusDisp,
              thirdPartyDetails: data.thirdPartyDetails,
              opticReference: data.opticReference,
              processedBannerMessage: data.processedBannerMessage,
              isBureauUser: isBureauUser(req),
              isAddChangeVisible: data.responseClone.processingStatus !== 'Closed',
              catchmentWarning: req.session[`catchmentWarning-${id}`],
              backLinkUrl: 'inbox.todo.get',
            });
          } catch (err) {
            app.logger.crit('Failed when fetching the juror\'s catchement area: ', {
              auth: req.session.authentication,
              data: { id },
              error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
            });

            // NO CATCHEMENT AREA FOR POSTCODE
            if (err.statusCode === 404) {
              app.logger.crit('No catchment area for juror\'s postcode: ', {
                auth: req.session.authentication,
                data: { id },
                error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
              });

              req.session[`catchmentWarning-${id}`] = resolveCatchmentResponse([], req.session.locCode);

              return res.render('response/detail', {
                method: type || 'digital',
                displayActionsButtonMenu: true,
                replyType: resolveReplyType(data.responseClone),
                response: data.responseClone,
                nameDetails: data.nameDetails,
                addressDetails: data.addressDetails,
                eligibilityDetails: data.eligibilityDetails,
                jurorDetails: data.jurorDetails,
                importantNavItems: data.importantNavItems,
                processingStatusDisp: data.processingStatusDisp,
                thirdPartyDetails: data.thirdPartyDetails,
                opticReference: data.opticReference,
                processedBannerMessage: data.processedBannerMessage,
                isBureauUser: isBureauUser(req),
                isAddChangeVisible: data.responseClone.processingStatus !== 'Closed',
                catchmentWarning: req.session[`catchmentWarning-${id}`],
                backLinkUrl: 'inbox.todo.get',
              });
            }

            return res.redirect(app.namedRoutes.build('homepage.get'));
          }
    }

    return res.render('response/detail', {
      method: req.params['type'] || 'digital',
      displayActionsButtonMenu: true,
      replyType: resolveReplyType(data.responseClone),
      response: data.responseClone,
      nameDetails: data.nameDetails,
      addressDetails: data.addressDetails,
      eligibilityDetails: data.eligibilityDetails,
      jurorDetails: data.jurorDetails,
      importantNavItems: data.importantNavItems,
      processingStatusDisp: data.processingStatusDisp,
      thirdPartyDetails: data.thirdPartyDetails,
      opticReference: data.opticReference,
      processedBannerMessage: data.processedBannerMessage,
      isAddChangeVisible: data.responseClone.processingStatus !== 'Closed',
      isBureauUser: isBureauUser(req),
      backLinkUrl: 'inbox.todo.get',
    });
  }

  const getOpticReferenceError = (app) => (req, res) => async (err) => {
    app.logger.crit('Failed when fetching the juror\'s optic reference: ', {
      auth: req.session.authentication,
      data: req.params['id'],
      error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
    });

    return res.redirect(app.namedRoutes.build('homepage.get'));
  }

  module.exports.getCheckCanAccommodate = (app) => (req, res) => {
    const { id, type } = req.params;
    const tmpErrors = _.clone(req.session.errors)

    delete req.session.errors;
    delete req.session.formFields;

    return res.render('summons-management/_common/check-can-accommodate', {
      jurorNumber: id,
      type,
      jurorDetails: req.session.jurorDetails,
      cancelUrl: modUtils
        .opticReferenceRedirectUrl(id, app.namedRoutes, type),
      errors: {
        title: 'Please check the form',
        count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
        items: tmpErrors,
      },
    });
  };

  module.exports.postCheckCanAccommodate = (app) => async (req, res) => {
    const { id, type } = req.params;

    const validatorResult = validate(req.body, opticReferenceValidator.opticReferenceAdd());

    if (typeof validatorResult !== 'undefined') {
      req.session.errors = validatorResult;

      return res.redirect(app.namedRoutes.build('response.check-can-accommodate.get', { id, type }));
    }

    try {
      await opticReferenceObj.post(
        req,
        req.body,
        id,
        req.session.jurorDetails.poolNumber,
      );

      app.logger.info('Posted a new Optic reference: ', {
        auth: req.session.authentication,
        data: req.body,
      });

      return res.redirect(modUtils
        .opticReferenceRedirectUrl(id, app.namedRoutes, type));
    } catch (err) {
      app.logger.crit('Something went wrong when adding the optic reference: ', {
        auth: req.session.authentication,
        data: req.body,
        error: (typeof err.error !== 'undefined') ? err.error : err.toString(),
      });

      return res.redirect(app.namedRoutes.build('homepage.get'));
    }
  };

  module.exports.getViewJurorRecord = (app) => (req, res) => {
    req.session.isJurorSearchResult = true;
    //return res.redirect(app.namedRoutes.build('juror-record.search.get') + `?jurorNumber=${req.params.id}`);

    const paramValue = modUtils.validateQueryParam(req, res, `?jurorNumber=${req.params.id}`);
    if (!paramValue) {
      return;
    }

    return res.redirect(
      app.namedRoutes.build('juror-record.search.get') + `?jurorNumber=${paramValue}`,
    );
  };

  // Helper functions
  const isComplete = (elements) => {
    let el;
    for (el in elements) {
      if (el === 'address') {
        const address = elements[el];
        let line;
        for (line in address) {
          if (address[line] === null || typeof address[line] === 'undefined' || address[line] === '') return false;
        }
      } else {
        if (elements[el] === null || typeof elements[el] === 'undefined' || elements[el] === '') return false;
      }
    } 

    return true;
  }

  const resolveJurorName = (response) => {
    const newNameRender = [response.title, response.firstName, response.lastName]
        .filter(function(val) {
          return val;
        }).join(' ');
    const nameRender = [response.existingTitle, response.existingFirstName, response.existingLastName]
        .filter(function(val) {
          return val;
        }).join(' ');
    const hasNewName = newNameRender !== nameRender;

    return {
      changed: (hasNewName === true),
      currentName: (hasNewName) ? newNameRender : nameRender,
      oldName: (hasNewName) ? nameRender : null,
      headerNameRender: (hasNewName) ? newNameRender : nameRender,
      title: (hasNewName) ? response.title : response.existingTitle,
      firstName: (hasNewName) ? response.firstName : response.existingFirstName,
      lastName: (hasNewName) ? response.lastName : response.existingLastName,
    };
  }

  const resolveJurorAddress = (response) => {
    const newAddressRender = filters.buildSummonsAddress([
      response.addressLineOne,
      response.addressLineTwo,
      response.addressLineThree,
      response.addressTown,
      response.addressCounty,
      response.addressPostcode,
      '',
    ]);
    const addressRender = filters.buildSummonsAddress([
      response.existingAddressLineOne,
      response.existingAddressLineTwo,
      response.existingAddressLineThree,
      response.existingAddressTown,
      response.existingAddressCounty,
      response.existingAddressPostcode,
      '',
    ]);
    const hasNewAddress = newAddressRender !== addressRender;

    return {
      changed: (hasNewAddress === true),
      currentAddress: (hasNewAddress) ? newAddressRender : addressRender,
      oldAddress: (hasNewAddress) ? addressRender : null,

      address1: (hasNewAddress) ? response.addressLineOne : response.existingAddressLineOne,
      address2: (hasNewAddress) ? response.addressLineTwo : response.existingAddressLineTwo,
      address3: (hasNewAddress) ? response.addressLineThree : response.existingAddressLineThree,
      address4: (hasNewAddress) ? response.addressTown : response.existingAddressTown,
      address5: (hasNewAddress) ? response.addressCounty : response.existingAddressCounty,
      address6: (hasNewAddress) ? response.addressPostcode : response.existingAddressPostcode,
    };
  }

  const resolveJurorDob = (response) => {
    const newDateOfBirth = response.dateOfBirth;
    const currentAge = moment(response.serviceStartDate, 'YYYY-MM-DD')
      .diff(moment(response.dateOfBirth, 'YYYY-MM-DD'), 'years');

    return {
      changed: false,
      current: newDateOfBirth,
      currentAge: currentAge,
      ageIneligible: currentAge < 18 || currentAge > 75,
    };
  }

  const resolveJurorEmail = (response) => {
    const newEmailAddress = response.emailAddress;

    return {
      changed: false,
      current: newEmailAddress,
    };
  }

  const resolveThirdParty = (thirdParty) => {
    const isThirdParty = !(thirdParty.relationship === '' || thirdParty.relationship === null)
      || !(thirdParty.thirdPartyReason === '' || thirdParty.thirdPartyReason === null)
      || !(thirdParty.thirdPartyFName === '' || thirdParty.thirdPartyFName === null)
      || !(thirdParty.thirdPartyLName === '' || thirdParty.thirdPartyLName === null)
      || !(thirdParty.mainPhone === '' || thirdParty.mainPhone === null)
      || !(thirdParty.emailAddress === '' || thirdParty.emailAddress === null)
      || !(thirdParty.otherPhone === '' || thirdParty.otherPhone === null);
    
    return {
      isThirdParty: isThirdParty,
      relationship: thirdParty.relationship,
      reason: thirdParty.thirdPartyReason,
      name: thirdParty.thirdPartyFName ? `${thirdParty.thirdPartyFName}${thirdParty.thirdPartyLName ? ` ${thirdParty.thirdPartyLName}` : ''}` : null,
      useJurorEmailDetails: thirdParty.useJurorEmailDetails,
      useJurorPhoneDetails: thirdParty.useJurorPhoneDetails,
      mainPhone: thirdParty.mainPhone,
      otherPhone: thirdParty.otherPhone,
      email: thirdParty.emailAddress,
    };
  }

  const resolveReplyType = (response) => {
    if (response.thirdParty.thirdPartyReason !== null) {
      if (response.processingStatus === 'CLOSED' && response.thirdParty.thirdPartyReason === 'Deceased') {
        return 'DECEASED';
      }
    }

    if (!response.jurorDetailsComplete || !response.eligibilityComplete || !response.signed) {
      return 'INELIGIBLE';
    }

    if (!response.eligibility.livedConsecutive
      || response.eligibility.mentalHealthAct
      || response.eligibility.mentalHealthCapacity
      || response.eligibility.onBail
      || response.eligibility.convicted) {
      return 'INELIGIBLE';
    }

    if (typeof response.deferral !== 'undefined' && response.deferral) {
      return 'DEFERRAL';
    }

    if (typeof response.excusal !== 'undefined' && response.excusal) {
      if (response.excusalReason === 'D') return 'DECEASED';

      return 'EXCUSAL';
    }

    return 'NEEDS REVIEW';
  }

  const resolveProcessingStatusDisplay = (status) => {
    let resolvedStatus = status;

    switch (status) {
    case 'Closed':
      resolvedStatus = 'Completed';
      break;
    case 'Awaiting Court':
      resolvedStatus = 'Awaiting court reply';
      break;
    case 'Awaiting Juror':
      resolvedStatus = 'Awaiting juror info';
      break;
    }

    return resolvedStatus;
  }

  const createDeferralDate = (deferredToDate) => {
    const [day, month, year] = deferredToDate.split('/')
    const intDay = parseInt(day), intMonth = parseInt(month), intYear = parseInt(year)
    const date = new Date(intYear, intMonth - 1, intDay, 12, 0, 0);  // Date takes a 0-11 month range, set to midday

    return date;
  }

  const resolveCatchmentResponse = (courtsInCatchment, currentLocationCode) => {
    const catchment = {
      currentLocationCode: currentLocationCode,
      isOutwithCatchment: true,
      courts: [],
    };

    for (let court of courtsInCatchment) {
      if (court.locationCode === currentLocationCode) {
        catchment.isOutwithCatchment = false;
      }
      if (court.locationCode !== '400') {
        court.formattedName = modUtils.transformCourtName(court);
        catchment.courts.push(court);
      }
    }

    return catchment;
  };

  module.exports.resolveCatchmentResponse = resolveCatchmentResponse;

  const isEligibilityComplete = (eligibility) => {
    const eligibilityValues = getEligibilityDetails(eligibility);

    const eligibilityOverviewValues = Object.fromEntries(
      Object.entries(eligibilityValues).filter(([key]) => !key.endsWith('Details'))
    );

    if (!isComplete(eligibilityOverviewValues)) return false;

    for (const [key, value] of Object.entries(eligibilityOverviewValues)) {
      if (key === 'livedConsecutive' && value === 'no') {
        if (typeof eligibilityValues[`${key}Details`] === 'undefined' ||
          eligibilityValues[`${key}Details`] === null ||
          eligibilityValues[`${key}Details`] === '') {
          return false;
        }
      } else if (key !== 'livedConsecutive' && value === 'yes') {
        if (typeof eligibilityValues[`${key}Details`] === 'undefined' ||
          eligibilityValues[`${key}Details`] === null ||
          eligibilityValues[`${key}Details`] === '') {
          return false;
        }
      }
    }

    return true;
  };

  const getDigitalAddressDetails = (data) => {
    const newAddressRender = [
      data.newJurorAddress1,
      data.newJurorAddress2,
      data.newJurorAddress3,
      data.newJurorAddress4,
      data.newJurorAddress5,
      data.newJurorAddress6,
      data.newJurorPostcode,
    ].filter(function(val) {
      return typeof val !== 'undefined' && val !== null && val.length > 0;
    }).join('<br>');

    const addressRender = [
      data.jurorAddress1,
      data.jurorAddress2,
      data.jurorAddress3,
      data.jurorAddress4,
      data.jurorAddress5,
      data.jurorAddress6,
      data.jurorPostcode,
    ].filter(function(val) {
      return typeof val !== 'undefined' && val !== null && val.length > 0;
    }).join('<br>');

    const hasNewAddress = newAddressRender !== addressRender;

    return {
      changed: (hasNewAddress === true),
      currentAddress: (hasNewAddress) ? newAddressRender : addressRender,
      oldAddress: (hasNewAddress) ? addressRender : null,
      address1: (hasNewAddress) ? data.newJurorAddress1 : data.jurorAddress1,
      address2: (hasNewAddress) ? data.newJurorAddress2 : data.jurorAddress2,
      address3: (hasNewAddress) ? data.newJurorAddress3 : data.jurorAddress3,
      address4: (hasNewAddress) ? data.newJurorAddress4 : data.jurorAddress4,
      address5: (hasNewAddress) ? data.newJurorAddress5 : data.jurorAddress5,
      address6: (hasNewAddress) ? data.newJurorAddress6 : data.jurorAddress6,
      postcode: (hasNewAddress) ? data.newJurorPostcode : data.jurorPostcode,
    };
  }

  module.exports.getDigitalAddressDetails = getDigitalAddressDetails;

})();
