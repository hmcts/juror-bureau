(function() {
  'use strict';

  const _ = require('lodash');
  const validate = require('validate.js');
  const enterExpensesValidator = require('../../../../config/validation/enter-expenses');
  const {
    getEnteredExpensesDAO,
    postEditedExpensesDAO,
    postRecalculateSummaryTotalsDAO,
  } = require('../../../../objects/expense-record');
  const { getCourtLocationRates } = require('../../../../objects/court-location');
  const { jurorRecordDetailsDAO } = require('../../../../objects');

  module.exports.getEnterExpenses = (app) => {
    return async function(req, res) {
      const { jurorNumber, locCode } = req.params;
      const { date } = req.query;
      const page = parseInt(req.query.page);
      const encodedDate = encodeURIComponent(date);
      const encodedPage = encodeURIComponent(page);

      // Some quick handler if there is no date in the query param
      if (!date || date === '' || !page) {
        return res.render('_errors/generic');
      }

      delete req.session.jurorsLoss;
      delete req.session.lossCap;
      delete req.session.currentExpensePage;
      delete req.session.nonAttendanceDay;

      const tmpErrors = _.cloneDeep(req.session.errors)
        , postUrls = {
          saveAndNextUrl: app.namedRoutes.build('juror-management.enter-expenses.post', {
            jurorNumber,
            locCode,
          }) + `?date=${encodedDate}&page=${encodedPage}&action=next`,
          saveAndBackUrl: app.namedRoutes.build('juror-management.enter-expenses.post', {
            jurorNumber,
            locCode,
          }) + `?date=${encodedDate}&page=${encodedPage}&action=back`,
          applyToAllUrl: app.namedRoutes.build('juror-management.enter-expenses.apply-to-all.post', {
            jurorNumber,
            locCode,
          }) + `?date=${encodedDate}&page=${encodedPage}`,
        }
        , cancelUrl = app.namedRoutes.build('juror-management.unpaid-attendance.expense-record.get', {
          jurorNumber,
          locCode,
          status: 'draft',
        });
      let tmpBody, responses;

      try {
        const _expensesData = getEnteredExpensesDAO.post(req, locCode, jurorNumber, {
          'expenseDates': [date],
        });


        const _jurorDetails = jurorRecordDetailsDAO.post(req, [{
          jurorNumber,
          jurorVersion: null,
          include: ['NAME_DETAILS'],
        }]);

        responses = await Promise.all([_expensesData, _jurorDetails]);

        app.logger.info('Fetched expenses data and juror details for', {
          auth: req.session.authentication,
          data: {
            jurorNumber,
            locCode,
            attendanceDate: date,
          },
        });

      } catch (err) {
        app.logger.crit('Failed to fetch draft expense for: ', {
          auth: req.session.authentication,
          data: {
            jurorNumber,
            locCode,
          },
          error: typeof err.error !== 'undefined' ? err.error : err.toString(),
        });

        return res.render('_errors/generic', { err });
      }

      const expensesData = responses[0][0];
      const jurorDetails = responses[1]['0'];

      // Mimicing paginating the list, returning same header data but expenses list will be filtered to 1
      const pagination = buildExpensesPagination(app, req, res, page);

      const renderTemplate = expensesData.noneAttendanceDay
        ? 'expenses/enter-expenses-non-attendance.njk'
        : 'expenses/enter-expenses.njk';

      req.session.nonAttendanceDay = expensesData.noneAttendanceDay;

      if (!req.session.tmpBody) {
        tmpBody = manipulateExpensesApiData(expensesData);
      } else {
        tmpBody = _.cloneDeep(req.session.tmpBody);
      }

      delete req.session.errors;
      delete req.session.tmpBody;
      delete req.session.lowerLossCap;

      const [timeSpentAtCourtHour, timeSpentAtCourtMinute] = expensesData.time.timeSpentAtCourt.split(':');

      if (req.session.editExpenseTravelOverLimit && req.session.editExpenseTravelOverLimit[date] && req.session.editExpenseTravelOverLimit[date].body) {
        tmpBody = req.session.editExpenseTravelOverLimit[date].body;
      }

      return res.render(renderTemplate, {
        postUrls,
        cancelUrl,
        pagination,
        expensesData,
        jurorDetails,
        timeSpentAtCourt: {
          hour: timeSpentAtCourtHour,
          minute: timeSpentAtCourtMinute,
        },
        jurorNumber,
        locCode,
        status: 'draft',
        tmpBody,
        errors: {
          title: 'Please check the form',
          count: typeof tmpErrors !== 'undefined' ? Object.keys(tmpErrors).length : 0,
          items: tmpErrors,
        },
      });
    };
  };

  module.exports.postEnterExpenses = (app) => {
    return async function(req, res) {
      const { jurorNumber, locCode } = req.params;
      const { date, action, ['travel-over-limit']: travelOverLimit } = req.query;
      const page = parseInt(req.query['page']);
      const nonAttendanceDay = _.clone(req.session.nonAttendanceDay);
      const nextDate = req.session.expensesData.dates[page];
      const nextPage = page + 1;
      const encodedDate = encodeURIComponent(date);
      const encodedPage = encodeURIComponent(page);
      const encodedNextDate = encodeURIComponent(nextDate);
      const encodedNextPage = encodeURIComponent(nextPage);
      let validatorResult;

      delete req.session.nonAttendanceDay;

      if (travelOverLimit === 'true') {
        req.body = req.session.editExpenseTravelOverLimit[date].body;
      }

      req.body.applyToAllDays =
        !Array.isArray(req.body.applyToAllDays) ? [req.body.applyToAllDays] : req.body.applyToAllDays;

      if (nonAttendanceDay) {
        validatorResult = validate(req.body, enterExpensesValidator.nonAttendanceDay());
      } else {
        req.body.travelType =
        !Array.isArray(req.body.travelType) ? [req.body.travelType] : req.body.travelType;

        validatorResult = validate(req.body, enterExpensesValidator.attendanceDay());
      }

      if (typeof validatorResult !== 'undefined') {
        req.session.errors = validatorResult;
        req.session.tmpBody = req.body;

        return res.redirect(app.namedRoutes.build('juror-management.enter-expenses.get', {
          jurorNumber,
          locCode,
        }) + `?date=${encodedDate}&page=${encodedPage}`);
      }

      const data = buildDataPayload(req.body, nonAttendanceDay);

      data['dateOfExpense'] = date;

      if (!travelOverLimit) {
        const { showTravelOverLimit, error } = await isTravelOverLimit(app, req);

        if (req.session.editExpenseTravelOverLimit) {
          req.session.editExpenseTravelOverLimit[date] = {
            body: req.body,
          };
        } else {
          req.session.editExpenseTravelOverLimit = {};
          req.session.editExpenseTravelOverLimit[date] = {
            body: req.body,
          }
        }

        if (error) {
          app.logger.crit('Failed to check if travel is over the limit', {
            auth: req.session.authentication,
            data: {
              jurorNumber,
              locCode,
            },
            error: typeof error.error !== 'undefined' ? error.error : error.toString(),
          });

          return res.render('_errors/generic', { err: error });
        }

        if (showTravelOverLimit) {
          const cancelUrl = app.namedRoutes.build('juror-management.enter-expenses.get', {
            jurorNumber,
            locCode,
          }) + `?date=${encodedDate}&page=${encodedPage}`;
          let continueUrl = app.namedRoutes.build('juror-management.enter-expenses.post', {
            jurorNumber,
            locCode,
          }) + `?date=${encodedDate}&page=${encodedPage}&action=back&travel-over-limit=true`;

          if (action === 'next' && nextDate) {
            continueUrl = app.namedRoutes.build('juror-management.enter-expenses.post', {
              jurorNumber,
              locCode,
            }) + `?date=${encodedDate}&page=${encodedPage}&action=next&travel-over-limit=true`;
          }

          req.session.editExpenseTravelOverLimit[date].continueUrl = continueUrl;
          req.session.editExpenseTravelOverLimit[date].cancelUrl = cancelUrl;
          req.session.editExpenseTravelOverLimit[date].travelOverLimit = {
            ...showTravelOverLimit,
          };

          return res.redirect(app.namedRoutes.build('juror-management.enter-expenses.travel-over-limit.get', {
            jurorNumber,
            locCode,
          }) + '?date=' + encodedDate);
        }
      }

      try {
        const payload = {
          'expenseList': [{ ...data }],
        };

        await postRecalculateSummaryTotalsDAO.post(req, locCode, jurorNumber, payload);
      } catch (err) {
        if (err.error?.code === 'EXPENSES_CANNOT_BE_LESS_THAN_ZERO') {
          req.session.tmpBody = {
            ...req.body,
            date,
            page,
          };

          return res.redirect(app.namedRoutes.build('juror-management.enter-expenses.total-less-zero.get', {
            jurorNumber,
            locCode,
          }));
        }
      }

      try {
        const { '0': response } = await postEditedExpensesDAO.put(req, locCode, jurorNumber, 'DRAFT', [data]);

        if (response.financialLossWarning) {
          req.session.financialLossWarning = response.financialLossWarning;

          req.session.nextExpensePage = action === 'next' ? nextPage : false;
          req.session.nextExpenseDate = action === 'next' ? nextDate : false;

          return res.redirect(app.namedRoutes.build('juror-management.enter-expenses.loss-over-limit.get', {
            jurorNumber,
            locCode,
          }));
        }

        if (action === 'next' && nextDate) {
          return res.redirect(app.namedRoutes.build('juror-management.enter-expenses.get', {
            jurorNumber,
            locCode,
          }) + `?date=${encodedNextDate}&page=${encodedNextPage}`);
        }

        return res.redirect(app.namedRoutes.build('juror-management.unpaid-attendance.expense-record.get', {
          jurorNumber,
          locCode,
          status: 'draft',
        }));
      } catch (err) {
        app.logger.crit('Failed to update a draft expense: ', {
          auth: req.session.authentication,
          data: {
            jurorNumber,
          },
          error: typeof err.error !== 'undefined' ? err.error : err.toString(),
        });

        return res.render('_errors/generic', { err });
      }
    };
  };

  module.exports.getLossOverLimit = (app) => {
    return function(req, res) {
      const { jurorNumber, locCode } = req.params;

      return res.render('expenses/loss-over-limit.njk', {
        jurorLossData: req.session.financialLossWarning,
        processUrl: app.namedRoutes.build('juror-management.enter-expenses.loss-over-limit.post', {
          jurorNumber,
          locCode,
        }),
      });
    };
  };

  module.exports.postLossOverLimit = (app) => {
    return function(req, res) {
      const { jurorNumber, locCode } = req.params;
      const date = req.session.nextExpenseDate;
      const page = req.session.nextExpensePage;

      delete req.session.financialLossWarning;
      delete req.session.nextExpensePage;
      delete req.session.nextExpenseDate;

      if (req.session.editExpenseLossOverLimitNextUrl) {
        const nextUrl = req.session.editExpenseLossOverLimitNextUrl;

        delete req.session.editExpenseLossOverLimitNextUrl;

        return res.redirect(nextUrl);
      }

      if (date && page) {
        const encodedDate = encodeURIComponent(date);
        const encodedPage = encodeURIComponent(page);

        return res.redirect(app.namedRoutes.build('juror-management.enter-expenses.get', {
          jurorNumber,
          locCode,
        }) + `?date=${encodedDate}&page=${encodedPage}`);
      }

      return res.redirect(app.namedRoutes.build('juror-management.unpaid-attendance.expense-record.get', {
        jurorNumber,
        locCode,
        status: 'draft',
      }));
    };
  };

  module.exports.getTravelOverLimit = (app) => {
    return async function(req, res) {
      const { date } = req.query;
      if (!req.session.editExpenseTravelOverLimit || !req.session.editExpenseTravelOverLimit[date]) {
        app.logger.crit('Tried to navigate back to loss-over-limit page without the session data', {
          auth: req.session.authentication,
        });

        return res.render('_errors/generic');
      }

      const { continueUrl, cancelUrl, travelOverLimit, body } = req.session.editExpenseTravelOverLimit[date];

      return res.render('expenses/travel-over-limit.njk', {
        continueUrl,
        cancelUrl,
        travelOverLimit,
        body,
      });
    };
  };

  module.exports.postApplyExpensesToAll = (app) => {
    return async function(req, res) {
      const { jurorNumber, locCode } = req.params;
      const page = parseInt(req.query['page']) || 1;
      const date = req.query.date;
      const encodedDate = encodeURIComponent(date);
      const encodedPage = encodeURIComponent(page);
      const redirectUrl = app.namedRoutes.build('juror-management.enter-expenses.get', {
        jurorNumber,
        locCode,
      }) + `?date=${encodedDate}&page=${encodedPage}`;

      if (!req.body.applyToAllDays) {
        req.session.errors = {
          applyToAllDays: [{
            summary: 'Select at least one option to copy and apply',
            details: 'Select at least one option to copy and apply',
          }],
        };

        req.session.tmpBody = req.body;

        return res.redirect(redirectUrl);
      }

      const validator = req.session.nonAttendanceDay
        ? enterExpensesValidator.nonAttendanceDay()
        : enterExpensesValidator.attendanceDay();
      const validatorResult = validate(req.body, {
        otherCostsDescription: validator.otherCostsDescription,
      });

      if (validatorResult) {
        req.session.errors = validatorResult;
        req.session.tmpBody = req.body;

        return res.redirect(redirectUrl);
      }

      const data = buildDataPayload(req.body, req.session.nonAttendanceDay);

      data['dateOfExpense'] = date;
      data['applyToDays'] = [];

      if (req.body.applyToAllDays.includes('lossOfEarnings')) {
        data.applyToDays.push('LOSS_OF_EARNINGS');
      }
      if (req.body.applyToAllDays.includes('extraCareCosts')) {
        data.applyToDays.push('EXTRA_CARE_COSTS');
      }
      if (req.body.applyToAllDays.includes('otherCosts')) {
        data.applyToDays.push('OTHER_COSTS');
      }
      if (req.body.applyToAllDays.includes('travel')) {
        data.applyToDays.push('TRAVEL_COSTS');
      }
      if (req.body.applyToAllDays.includes('paymentMethod')) {
        data.applyToDays.push('PAY_CASH');
      }

      try {
        await postEditedExpensesDAO.put(req, locCode, jurorNumber, 'DRAFT', [data]);

        return res.redirect(redirectUrl);
      } catch (err) {
        app.logger.crit('Failed to update expenses for all draft days: ', {
          auth: req.session.authentication,
          data: {
            jurorNumber,
          },
          error: typeof err.error !== 'undefined' ? err.error : err.toString(),
        });

        return res.render('_errors/generic', { err });
      }
    };
  };

  module.exports.getTotalLessThanZero = (app) => {
    return function(req, res) {
      const { jurorNumber, locCode } = req.params;
      const { date, page } = req.session.tmpBody;
      const encodedDate = encodeURIComponent(date);
      const encodedPage = encodeURIComponent(page);

      return res.render('expenses/total-less-than-zero.njk', {
        defaultExpensesUrl: app.namedRoutes.build('juror-management.default-expenses.get', {
          jurorNumber,
          locCode,
        }),
        cancelUrl: app.namedRoutes.build('juror-management.enter-expenses.get', {
          jurorNumber,
          locCode,
        }) + `?date=${encodedDate}&page=${encodedPage}`,
      });
    };
  };

  module.exports.getRecalculateTotals = (app) => {
    return async function(req, res) {
      const { jurorNumber, locCode } = req.params;
      const { status } = req.query;

      delete req.body._csrf;

      const data = {
        'expenseList': [
          req.body,
        ],
      };

      try {
        const response = await postRecalculateSummaryTotalsDAO.post(req, locCode, jurorNumber, data);

        app.logger.info('Recalculated summary totals for: ', {
          auth: req.session.authentication,
          data: {
            jurorNumber,
            locCode,
          },
        });

        return res.render('expenses/_partials/summary.njk', {
          expenseData: response.expenseDetails[0],
          expenseTotals: response.totals,
          status,
        });
      } catch (err) {
        app.logger.crit('Failed to recalculate the summary totals: ', {
          auth: req.session.authentication,
          data: {
            jurorNumber,
            locCode,
          },
          error: typeof err.error !== 'undefined' ? err.error : err.toString(),
        });

        return res.render('expenses/_partials/recalculate-error-banner.njk', {
          isLessThanPaid: err.error?.code === 'EXPENSE_VALUES_REDUCED_LESS_THAN_PAID',
          isLessThanZero: err.error?.code === 'EXPENSES_CANNOT_BE_LESS_THAN_ZERO'
        });
      }
    };
  };

  function buildExpensesPagination(app, req, res, page) {
    let pagination = {
      currPage: page,
      totalPages: req.session.expensesData.total,
    };

    delete req.session.totalPages;

    req.session.totalPages = pagination.totalPages;

    const nextDate = req.session.expensesData.dates[page];
    const prevDate = req.session.expensesData.dates[page - 2];
    const encodedNextDate = encodeURIComponent(nextDate);
    const encodedPreviousDate = encodeURIComponent(prevDate);
    const encodedNextPage = encodeURIComponent(page + 1);
    const encodedPreviousPage = encodeURIComponent(page - 1);

    if (req.session.expensesData.total > 1) {
      if (page !== 1) {
        pagination.prevLink = app.namedRoutes.build('juror-management.enter-expenses.get', {
          jurorNumber: req.params.jurorNumber,
          locCode: req.params.locCode,
        }) + `?date=${encodedPreviousDate}&page=${encodedPreviousPage}`;
      }
      if (page !== req.session.expensesData.total) {
        pagination.nextLink = app.namedRoutes.build('juror-management.enter-expenses.get', {
          jurorNumber: req.params.jurorNumber,
          locCode: req.params.locCode,
        }) + `?date=${encodedNextDate}&page=${encodedNextPage}`;
      }
    }

    return pagination;
  }

  function buildDataPayload(body, nonAttendanceDay) {
    let data = {};

    if (nonAttendanceDay) {
      data = {
        paymentMethod: body.paymentMethod,
        time: {
          payAttendance: body.payAttendance,
        },
        financialLoss: {
          lossOfEarningsOrBenefits: body.lossOfEarnings,
          extraCareCost: body.extraCareCosts,
          otherCosts: body.otherCosts,
          otherCostsDescription: body.otherCostsDescription,
        },
      };
    } else {
      data = {
        paymentMethod: body.paymentMethod,
        time: {
          payAttendance: body.payAttendance,
          travelTime: body['totalTravelTime-hour'].padStart(2, '0')
            + ':' + body['totalTravelTime-minute'].padStart(2, '0'),
        },
        travel: {
          traveledByCar: false,
          traveledByMotorcycle: false,
          traveledByBicycle: false,
          jurorsTakenCar: body.carPassengers,
          jurorsTakenMotorcycle: body.motoPassengers,
          milesTraveled: body.milesTravelled,
          parking: body.parking,
          publicTransport: body.publicTransport,
          taxi: body.taxi,
        },
        foodAndDrink: {
          foodAndDrinkClaimType: body.foodAndDrink,
          smartCardAmount: body.smartcardSpend,
        },
        financialLoss: {
          lossOfEarningsOrBenefits: body.lossOfEarnings,
          extraCareCost: body.extraCareCosts,
          otherCosts: body.otherCosts,
          otherCostsDescription: body.otherCostsDescription,
        },
      };

      if (body.travelType) {
        data.travel['traveledByCar'] = body.travelType.includes('car');
        data.travel['traveledByMotorcycle'] = body.travelType.includes('motorcycle');
        data.travel['traveledByBicycle'] = body.travelType.includes('bicycle');
      }
    }

    return data;
  }

  function manipulateExpensesApiData(data) {
    let formData;

    if (data.attendanceType === 'NON_ATTENDANCE') {
      formData = {
        payAttendance: data.time.payAttendance,
        lossOfEarnings: data.financialLoss.lossOfEarningsOrBenefits,
        extraCareCosts: data.financialLoss.extraCareCost,
        otherCosts: data.financialLoss.otherCosts,
        otherCostsDescription: data.financialLoss.otherCostsDescription,
      };
    } else {
      const [totalTravelTimeHour, totalTravelTimeMinute] = data.time.travelTime.split(':');

      formData = {
        'totalTravelTime-hour': totalTravelTimeHour,
        'totalTravelTime-minute': totalTravelTimeMinute,
        payAttendance: data.time.payAttendance,
        travelType: data.travelType,
        carPassengers: data.travel.jurorsTakenCar,
        motoPassengers: data.travel.jurorsTakenMotorcycle,
        milesTravelled: data.travel.milesTraveled,
        parking: data.travel.parking,
        publicTransport: data.travel.publicTransport,
        taxi: data.travel.taxi,
        lossOfEarnings: data.financialLoss.lossOfEarningsOrBenefits,
        extraCareCosts: data.financialLoss.extraCareCost,
        otherCosts: data.financialLoss.otherCosts,
        otherCostsDescription: data.financialLoss.otherCostsDescription,
        smartcardSpend: data.foodAndDrink.smartCardAmount,
      };
    }

    return formData;
  }

  async function isTravelOverLimit(app, req) {
    let showTravelOverLimit;

    try {
      const { publicTransport, taxi } = req.body;
      const response = await getCourtLocationRates.get(req, req.session.authentication.locCode);

      const publicTransportLimit = response.publicTransportSoftLimit;
      const taxiLimit = response.taxiSoftLimit;

      if (!publicTransportLimit && !taxiLimit) {
        return { showTravelOverLimit, error: false };
      }

      if (
        (publicTransportLimit && (Number(publicTransportLimit) < Number(publicTransport)))
        || (taxiLimit && (Number(taxiLimit) < Number(taxi)))
      ) {
        showTravelOverLimit = {
          publicTransportLimit: response.publicTransportSoftLimit,
          taxiLimit: response.taxiSoftLimit,
        };
      }

    } catch (error) {
      return { showTravelOverLimit, error };
    }

    return { showTravelOverLimit, error: false };
  }

})();
