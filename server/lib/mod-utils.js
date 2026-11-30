
(function() {
  'use strict';

  const _ = require('lodash');
  const crypto = require('crypto');
  const transformPoolType = require('../components/filters').transformPoolType;
  const { dateFilter, capitalizeFully, makeDate } = require('../components/filters');
  const moment = require('moment');
  const modUtils = require('../lib/mod-utils');
  const { LaunchDarkly } = require('./launchdarkly');
  const { isBureauUser } = require('../components/auth/user-type');

  module.exports.hasFlagAccess = async function(username, owner, flag) {
    // context object for launchdarkly
    // to verify a string hash we can use https://sha256algorithm.com/
    const context = {
      kind: 'user',
      key: modUtils.hash(username),
      owner,
    };

    return await LaunchDarkly.instance.variation(flag, context, false);
  };

  module.exports.matchUserCourt = function(courts, body) {
    let match = false;
    let courtCode;

    courtCode = body.courtNameOrLocation.toString().match(/\d+/g);

    return new Promise(function(resolve, reject) {
      courts.forEach(function(court) {
        if (parseInt(court.locationCode) === parseInt(courtCode[0])) {

          match = true;
          if (court.attendanceTime){
            court.attendanceTime = court.attendanceTime.match(/[\d:]+/g)[0] || null;
          }
          resolve(court);
        }
      });
      if (!match) {
        reject(false);
      }
    });
  };

  module.exports.transformCourtNames = function(courts) {
    return courts
      .sort((court1, court2) => court1.locationCode - court2.locationCode)
      .reduce((prev, court) => {
        if (court.locationCode === '400') {
          return prev;
        }

        prev.push(modUtils.transformCourtName(court));
        return prev;
      }, []);
  };

  module.exports.transformCourtName = function(court) {
    return capitalizeFully(court.locationName).trim().replace(',', '') + ' (' + court.locationCode + ')';
  };

  module.exports.getLocCodeFromCourtNameOrLocation = (courtNameOrLocation) => {
    if (!courtNameOrLocation) return null;

    let matches = courtNameOrLocation.match(/\d+/g);

    return matches ? matches[0] : null;
  };

  module.exports.transformPoolList = function(pools, status, tab, sortBy, sortOrder, includeRadioButtons = false) {
    const table = {
        head: [],
        rows: [],
      }
      , order = sortOrder || 'ascending';

    table.head.push(
      {
        id: 'poolNumber',
        value: 'Pool number',
        sort: sortBy === 'poolNumber' ? order : 'none',
        classes: includeRadioButtons ? 'govuk-!-padding-left-6': '',
      },
      {
        ...((status === 'created') ? (tab === 'court') ?
          {
            id: 'poolCapacity',
            value: 'Pool capacity',
            sort: sortBy === 'poolCapacity' ? order : 'none',
          } :
          {
            id: 'requestedFromBureau',
            value: 'Jurors requested',
            sort: sortBy === 'requestedFromBureau' ? order : 'none',
          } : {
          id: 'numberRequested',
          value: 'Jurors requested',
          sort: sortBy === 'numberRequested' ? order : 'none',
        }),
      },
      {
        id: 'courtName',
        value: 'Court name',
        sort: sortBy === 'courtName' ? order : 'none',
      },
      {
        id: 'poolType',
        value: 'Pool type',
        sort: sortBy === 'poolType' ? order : 'none',
      },
      {
        id: status === 'requested' ? 'returnDate' : 'serviceStartDate',
        value: 'Service start date',
        format: 'numeric',
        sort: !sortBy || (sortBy === 'returnDate' || sortBy === 'serviceStartDate') ? order : 'none',
      }
    );
    if (status === 'created') {
      table.head.splice(2, 0, {
        ...((tab === 'bureau') ? {
          id: 'confirmedFromBureau',
          value: 'Jurors confirmed',
          sort: sortBy === 'confirmedFromBureau' ? order : 'none',
        } : {
          id: 'jurorsInPool',
          value: 'Jurors in pool',
          sort: sortBy === 'jurorsInPool' ? order : 'none',
        }),
      });
      if (tab === 'court') {
        table.head.splice(3, 0, {
          id: 'respondedJurors',
          value: 'Responded jurors',
          sort: sortBy === 'respondedJurors' ? order : 'none',
        });
      }
    }

    // prepare the table rows
    pools.forEach(function(pool) {
      var item = []
        , getNumberRequested = function() {
          if (tab === 'court') {
            return pool.poolCapacity;
          }
          return (pool.numberRequested !== undefined)
            ? pool.numberRequested
            : pool.requestedFromBureau;
        }
        , getNumberConfirmed = function() {
          return (tab === 'bureau') ? pool.confirmedFromBureau : pool.jurorsInPool;
        }
        , getNumberResponded = function() {
          return (pool.respondedJurors !== undefined) ? pool.respondedJurors : pool.responded_jurors || 0;
        };

      // build a row object (each row needs to be its own array)
      item.push(
        { ...(includeRadioButtons ? {
          html:
            '<div class="govuk-radios govuk-radios--small" data-module="govuk-radios">' +
              '<div class="govuk-radios__item">' +
                '<input class="govuk-radios__input" id="' + pool.poolNumber + '" name="selectedPool" ' +
                  'type="radio" value="' + pool.poolNumber + '">' +
                '<label class="govuk-label govuk-radios__label" for="' + pool.poolNumber + '">' +
                  '<a href="/pool-management/pool-overview/' + pool.poolNumber + '" class="govuk-link">' +
                    pool.poolNumber +
                  '</a>' +
                '</label>' +
              '</div>' +
            '</div>',
          attributes: {
            'data-sort-value': pool.poolNumber,
          },
        } : {
          html: '<a href="/pool-management/pool-overview/' +
              pool.poolNumber + '" class="govuk-link">' + pool.poolNumber + '</a>',
          attributes: {
            'data-sort-value': pool.poolNumber,
          },
          classes: 'jd-middle-align',
        }),
        },
        {
          text: getNumberRequested(),
          attributes: {
            'data-sort-value': getNumberRequested(),
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(pool.courtName),
          attributes: {
            'data-sort-value': pool.courtName,
          },
          classes: 'jd-middle-align',
        },
        {
          text: (pool.poolType.length === 3) ? transformPoolType(pool.poolType) : capitalizeFully(pool.poolType),
          attributes: {
            'data-sort-value': pool.poolType,
          },
          classes: 'jd-middle-align',
        },
        {
          text: dateFilter(pool.attendanceDate, null, 'ddd DD MMM YYYY'),
          attributes: {
            'data-sort-value': pool.attendanceDate,
          },
          classes: 'govuk-!-text-align-right jd-middle-align',
        }
      );

      if (status === 'created') {
        item.splice(2, 0, {
          text: getNumberConfirmed(),
          attributes: {
            'data-sort-value': getNumberConfirmed(),
          },
          classes: 'jd-middle-align',
        });
      if (tab === 'court') {
        item.splice(3, 0, {
          text: getNumberResponded(),
          attributes: {
            'data-sort-value': getNumberResponded(),
          },
          classes: 'jd-middle-align',
        });
        }
      }

      table.rows.push(item);
    });

    return table;
  };

  module.exports.transformPoolsUnderRespondedList = function(pools, status, tab, sortBy, sortOrder, includeRadioButtons = false) {
    const table = {
        head: [],
        rows: [],
      }
      , order = sortOrder || 'ascending';

    table.head.push(
      {
        id: 'poolNumber',
        value: 'Pool number',
        sort: sortBy === 'poolNumber' ? order : 'none',
        classes: includeRadioButtons ? 'govuk-!-padding-left-6': '',
        sortable: false,
      },
      {
        id: 'courtName',
        value: 'Court',
        sort: sortBy === 'courtName' ? order : 'none',
        sortable: false,
      },
      {
        id: 'requestedFromBureau',
        value: 'Requested',
        sort: sortBy === 'requestedFromBureau' ? order : 'none',
        sortable: false,
      },
      {
        id: 'confirmedFromBureau',
        value: 'Confirmed',
        sort: sortBy === 'confirmedFromBureau' ? order : 'none',
        sortable: false,
      },
      {
        id: 'required',
        value: 'Required',
        sort: sortBy === 'required' ? order : 'none',
        sortable: false,
      }
    );


    // prepare the table rows
    pools.forEach(function(pool) {
      var item = []
        , getNumberRequested = function() {
          return (pool.requestedFromBureau !== undefined) ? pool.requestedFromBureau : 0;
        }
        , getNumberConfirmed = function() {
          return (pool.confirmedFromBureau !== undefined) ? pool.confirmedFromBureau : 0;
        }
         , getNumberRequired = function() {
          return (pool.required !== undefined) ? pool.required : 0;
        };

      // build a row object (each row needs to be its own array)
      item.push(
        {
          html: '<a href="/pool-management/pool-overview/' +
              pool.poolNumber + '" class="govuk-link">' + pool.poolNumber + '</a>',
          attributes: {
            'data-sort-value': pool.poolNumber,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(pool.courtName),
          attributes: {
            'data-sort-value': pool.courtName,
          },
          classes: 'jd-middle-align',
        },
        {
          text: getNumberRequested(),
          attributes: {
            'data-sort-value': getNumberRequested(),
          },
          classes: 'jd-middle-align',
        },
        {
          text: getNumberConfirmed(),
          attributes: {
            'data-sort-value': getNumberConfirmed(),
          },
          classes: 'jd-middle-align',
        },
        {
          text: getNumberRequired(),
          attributes: {
            'data-sort-value': getNumberRequired(),
          },
          classes: 'jd-middle-align',
        }
      );

      table.rows.push(item);
    });

    return table;
  };

  module.exports.transformCoETrialsList = function(trials) {
    const list = [];

    trials.forEach(function(trial) {
      list.push(
        [
          {
            html:
              '<div class="govuk-radios govuk-radios--small" data-module="govuk-radios">' +
                '<div class="govuk-radios__item">' +
                  '<input class="govuk-radios__input" id="' + trial.trialNumber + '" name="exemptionCaseNumber" ' +
                    'type="radio" value="' + trial.trialNumber + '">' +
                  '<label class="govuk-label govuk-radios__label" for="' + trial.trialNumber + '">' + trial.trialNumber + '</label>' +
                '</div>' +
              '</div>',
            attributes: {
              'data-sort-value': trial.trialNumber,
            },
          },
          {
            text: trial.defendants,
            attributes: {
              'data-sort-value': trial.defendants,
            },
            classes: 'jd-middle-align',
          },
          {
            text: capitalizeFully(trial.judge),
            attributes: {
              'data-sort-value': trial.judge,
            },
            classes: 'jd-middle-align',
          },
          {
            text: dateFilter(trial.startDate, 'YYYY,MM,DD', 'ddd DD MMM YYYY'),
            attributes: {
              'data-sort-value': makeDate(trial.startDate),
            },
            classes: 'jd-middle-align',
          },
          {
            text: trial.endDate ? dateFilter(trial.endDate, 'YYYY,MM,DD', 'ddd DD MMM YYYY') : '-',
            attributes: {
              'data-sort-value': trial.endDate ? trial.endDate : '-',
            },
            classes: 'jd-middle-align',
          },
        ]);
    });
    return list;
  };

  module.exports.transformSearchPoolList = function(pools) {
    var list = [];

    pools.forEach(function(pool) {
      list.push([{
        html: '<a href="/pool-management/pool-overview/' +
            pool.poolNumber + '" class="govuk-link">' + pool.poolNumber + '</a>',
        attributes: {
          'data-sort-value': pool.poolNumber,
        },
      },
      {
        text: pool.courtName,
        attributes: {
          'data-sort-value': pool.courtName,
        },
      },
      {
        text: pool.poolStage,
        attributes: {
          'data-sort-value': pool.poolStage,
        },
      },
      {
        text: pool.poolStatus,
        attributes: {
          'data-sort-value': pool.poolStatus,
        },
      },
      {
        text: pool.poolType,
        attributes: {
          'data-sort-value': pool.poolType,
        },
      },
      {
        text: dateFilter(pool.serviceStartDate, null, 'ddd DD MMM YYYY'),
        attributes: {
          'data-sort-value': pool.serviceStartDate,
        },
      }]);
    });

    return list;
  };

  module.exports.transformUnpaidAttendanceList = (unpaidAttendance, sortBy, sortOrder, locCode) => {
    const order = sortOrder || 'descending';
    const table = {
      head: [{
        id: 'jurorNumber',
        value: 'Juror Number',
        sort: sortBy === 'jurorNumber' ? order : 'none',
        sortable: true,
      },
      {
        id: 'poolNumber',
        value: 'Pool Number',
        sort: sortBy === 'poolNumber' ? order : 'none',
        sortable: true,
      },
      {
        id: 'firstName',
        value: 'First Name',
        sort: sortBy === 'firstName' ? order : 'none',
        sortable: true,
      },
      {
        id: 'lastName',
        value: 'Last Name',
        sort: sortBy === 'lastName' ? order : 'none',
        sortable: true,
      },
      {
        id: 'totalInDraft',
        value: 'Total in draft',
        sort: sortBy === 'totalInDraft' ? order : 'none',
        sortable: true,
      },
      {
        id: 'lastAttendanceDate',
        value: 'Last attendance date',
        sort: sortBy === 'lastAttendanceDate' ? order : 'none',
        sortable: true,
      },
      {
        id: 'viewExpenses',
        value: '',
        sortable: false,
      }],
      rows: [],
    };

    unpaidAttendance.forEach((unpaid) => {
      let item = [];

      item.push(
        {
          html: '<a href="/juror-management/record/' +
            unpaid.jurorNumber + '/expenses" class="govuk-link">' + unpaid.jurorNumber + '</a>',
          attributes: {
            'data-sort-value': unpaid.jurorNumber,
          },
        },
        {
          text: unpaid.poolNumber,
          attributes: {
            'data-sort-value': unpaid.poolNumber,
          },
        },
        {
          text: unpaid.firstName,
          attributes: {
            'data-sort-value': unpaid.firstName,
          },
        },
        {
          text: unpaid.lastName,
          attributes: {
            'data-sort-value': unpaid.lastName,
          },
        },
        {
          text: '£' + parseFloat(unpaid.totalUnapproved).toFixed(2),
          attributes: {
            'data-sort-value': unpaid.totalUnapproved,
          },
        },
        {
          text: dateFilter(makeDate(unpaid.lastAttendanceDate), 'YYYY,MM,DD', 'ddd DD MMM YYYY'),
          attributes: {
            'data-sort-value': makeDate(unpaid.lastAttendanceDate),
          },
        },
        {
          html: '<a href="/juror-management/unpaid-attendance/expense-record/' +
            unpaid.jurorNumber + '/' + locCode + '/draft" class="govuk-link">' + 'View expenses' + '</a>',
          attributes: {
            'data-sort-value': unpaid.totalUnapproved,
          },
        }
      );

      table.rows.push(item);
    });
    return table;
  };

  module.exports.transformCompletedJurorsList = (completedJurors, sortBy, sortOrder, checkedJurors, task) => {
    const order = sortOrder || 'ascending';
    const table = {
      head: [{
        id: 'jurorNumber',
        value: 'Juror Number',
        sort: sortBy === 'jurorNumber' ? order : 'none',
        sortable: true,
      },
      {
        id: 'firstName',
        value: 'First Name',
        sort: sortBy === 'firstName' ? order : 'none',
        sortable: true,
      },
      {
        id: 'lastName',
        value: 'Last Name',
        sort: sortBy === 'lastName' ? order : 'none',
        sortable: true,
      },
      {
        id: 'postcode',
        value: 'Postcode',
        sort: sortBy === 'postcode' ? order : 'none',
        sortable: true,
      }],
      rows: [],
    };

    if (task === 'uncomplete-service') {
      table.head.push({
        id: 'completionDate',
        value: 'Completion date',
        sort: !sortBy || sortBy === 'completionDate' ? order : 'none',
        sortable: true,
      });
    }

    const getJurorUrl = (jurorNumber) => {
      return `/juror-management/record/${jurorNumber}/${task === 'uncomplete-service' ? 'finance' : 'overview'}`;
    };

    completedJurors.forEach((juror) => {
      let item = [];
      let checked = checkedJurors.some(j => j.jurorNumber === juror.jurorNumber) ? 'checked' : '';

      item.push(
        {
          html: '<div class="govuk-checkboxes__item govuk-checkboxes--small moj-multi-select__checkbox">'
            + '<input type="checkbox" class="govuk-checkboxes__input select-check juror-select-check" id="select-'
            + juror.jurorNumber +'" '
            + 'name="selectedJurors"' + checked + ' value="' + juror.jurorNumber + '">'
            + '<label class="govuk-label govuk-checkboxes__label govuk-!-padding-0" for="select-'+ juror.jurorNumber +'">'
            + '<span class="govuk-visually-hidden">Select '+ juror.jurorNumber +'</span> </label> </div>',
          attributes: {
            'data-sort-value': juror.jurorNumber,
          },
          classes: 'jd-middle-align',
        },
        {
          html: `<a href="${getJurorUrl(juror.jurorNumber)}" class="govuk-link jd-middle-align">${juror.jurorNumber}</a>`,
          attributes: {
            'data-sort-value': juror.jurorNumber,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(juror.firstName),
          attributes: {
            'data-sort-value': juror.firstName,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(juror.lastName),
          attributes: {
            'data-sort-value': juror.lastName,
          },
          classes: 'jd-middle-align',
        },
        {
          text: juror.postcode,
          attributes: {
            'data-sort-value': juror.postcode,
          },
          classes: 'jd-middle-align',
        },
      );

      if (task === 'uncomplete-service') {
        item.push({
          text: dateFilter(juror.completionDate, null, 'ddd DD MMM YYYY'),
          attributes: {
            'data-sort-value': juror.completionDate,
          },
          classes: 'jd-middle-align',
        });
      }

      table.rows.push(item);
    });
    return table;
  };

  module.exports.transformRadioSelectTrialsList = (trials, sortBy, sortOrder, includeLocCodeValue = false) => {
    const table = {
        head: [],
        rows: [],
      }
      , order = sortOrder || 'ascending';

    table.head.push(
      {
        id: 'trialNumber',
        value: 'Trial number',
        sort: sortBy === 'trialNumber' ? order : 'none',
        classes: 'govuk-!-padding-left-6',
      },
      {
        id: 'names',
        value: 'Names',
        sort: sortBy === 'names' ? order : 'none',
      },
      {
        id: 'trialType',
        value: 'Trial type',
        sort: sortBy === 'trialType' ? order : 'none',
      },
      {
        id: 'courtName',
        value: 'Court',
        sort: sortBy === 'courtName' ? order : 'none',
      },
      {
        id: 'courtroom',
        value: 'Courtroom',
        sort: sortBy === 'courtroom' ? order : 'none',
      },
      {
        id: 'judge',
        value: 'Judge',
        sort: sortBy === 'judge' ? order : 'none',
      },
      {
        id: 'startDate',
        value: 'Start date',
        sort: sortBy === 'startDate' ? order : 'none',
      },
    );

    trials.forEach(function(trial) {
      const item = [];

      item.push(
        {
          html:
            '<div class="govuk-radios govuk-radios--small" data-module="govuk-radios">' +
              '<div class="govuk-radios__item">' +
                '<input class="govuk-radios__input" id="' + trial.trialNumber + '" name="selectedTrial" ' +
                  'type="radio" value="' + trial.trialNumber + (includeLocCodeValue ? `-${trial.courtLocationCode}` : '') + '">' +
                '<label class="govuk-label govuk-radios__label">' +
                  '<a href="/trial-management/trials/' + encodeURIComponent(trial.trialNumber) + '/'
                  + trial.courtLocationCode + '/detail'+ '" ' +
                  'class="govuk-link">' + trial.trialNumber + '</a></label>' +
              '</div>' +
            '</div>',
          attributes: {
            'data-sort-value': trial.trialNumber,
          },
        },
        {
          text: trial.defendants,
          attributes: {
            'data-sort-value': trial.defendants,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(trial.trialType),
          attributes: {
            'data-sort-value': trial.trialType,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(trial.courtLocationName),
          attributes: {
            'data-sort-value': trial.courtLocationName,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(trial.courtroom),
          attributes: {
            'data-sort-value': trial.courtroom,
          },
          classes: 'jd-middle-align',
        },
        {
          text: capitalizeFully(trial.judge),
          attributes: {
            'data-sort-value': trial.judge,
          },
          classes: 'jd-middle-align',
        },
        {
          text: dateFilter(makeDate(trial.startDate), 'YYYY,MM,DD', 'ddd DD MMM YYYY'),
          attributes: {
            'data-sort-value': makeDate(trial.startDate),
          },
          classes: 'jd-middle-align',
        },
      );

      table.rows.push(item);
    });

    return table;
  };


  // used to pad the pool request time with an extra 0 in case the user sets
  // 1 - 9... for example 8:5 would be padded to 08:05
  module.exports.padTime = function(time) {
    var tmpTime = _.clone(time);

    if (time.attendanceTimeHour.length === 1) {
      tmpTime.attendanceTimeHour = '0' + time.attendanceTimeHour;
    }

    if (time.attendanceTimeMinute.length === 1) {
      tmpTime.attendanceTimeMinute = '0' + time.attendanceTimeMinute;
    }

    return {
      hour: tmpTime.attendanceTimeHour,
      minute: tmpTime.attendanceTimeMinute,
    };
  };

  // this function is related to change-pool-number screen
  module.exports.transformPoolNumbers = function(pools) {
    var transformedPoolNumbers = [];

    pools.forEach(function(el) {
      transformedPoolNumbers.push(
        {
          key: {
            html: `<a class="govuk-link govuk-body" href="/pool-management/pool-overview/${el.poolNumber}">
              ${el.poolNumber}
            </a>`,
          },
          value: {
            text: dateFilter(el.attendanceDate, 'yyyy-MM-DD', 'ddd DD MMM YYYY'),
          },
        },
      );
    });

    return transformedPoolNumbers;
  };

  module.exports.constants = {
    PAGE_SIZE: 25,
    MAX_CORONER_JURORS: 250,
    PHONE_REGEX_OLD: /^[04(+][0-9\s-()]{8,14}$/,
    PHONE_REGEX: /^$|^(0[012345689][0-9]{8,9})$|(07[0-9]{9})$/,
    // eslint-disable-next-line max-len
    POSTCODE_REGEX: /^$|(([gG][iI][rR] {0,}0[aA]{2})|((([a-pr-uwyzA-PR-UWYZ][a-hk-yA-HK-Y]?[0-9][0-9]?)|(([a-pr-uwyzA-PR-UWYZ][0-9][a-hjkstuwA-HJKSTUW])|([a-pr-uwyzA-PR-UWYZ][a-hk-yA-HK-Y][0-9][abehmnprv-yABEHMNPRV-Y]))) {0,}[0-9][abd-hjlnp-uw-zABD-HJLNP-UW-Z]{2}))$/,
  };

  module.exports.poolStatus = {
    requested: 'REQUESTED',
    created: 'CREATED',
  };

  module.exports.poolType = {
    cro: 'CRO',
    cor: 'COR',
    civ: 'CIV',
    hgh: 'HGH',
  };

  module.exports.reasonsArrToObj = function(list) {
    let reasonsObject = {};

    list.forEach(reason => {
      if (reason.code === ' ' || reason.code === '') {
        reasonsObject[reason.code] = capitalizeFully(reason.description);
      } else {
        reasonsObject[reason.code] = reason.code + ' - ' + capitalizeFully(reason.description);
      }
      if (reasonsObject[reason.code].includes('Cjs')) {
        reasonsObject[reason.code] = reasonsObject[reason.code].replace('Cjs', 'CJS');
      }
      if (reasonsObject[reason.code].includes('(') && reasonsObject[reason.code].includes(')')) {
        const insideParen = reasonsObject[reason.code].substring(
          (reasonsObject[reason.code].indexOf('(') + 1), reasonsObject[reason.code].indexOf(')'));

        reasonsObject[reason.code] = reasonsObject[reason.code].replace(insideParen, insideParen.toLowerCase());
      }
    });

    return reasonsObject;
  };

  module.exports.buildSuggestedDate = function(date) {
    var tempDate = new Date();

    // this is to allow for testing
    if (typeof date !== 'undefined') {
      tempDate = new Date(date);
    }

    tempDate.setDate(tempDate.getDate() + 9 * 7);
    return dateFilter(tempDate, null, 'YYYY-MM-DD');
  };

  module.exports.transformPostcodes = function(data) {
    var postcodes = []
      , transformedPostcodes
      , courtYeld = 0;

    // if we get only 1 postcode we need to convert it to an array first
    if (data instanceof Array) {
      postcodes = data;
    } else {
      postcodes = [data];
    }

    transformedPostcodes = postcodes.map(function(postcode) {
      courtYeld = courtYeld + postcode.total;
      return {
        id: postcode.postCodePart.toLocaleUpperCase(),
        value: postcode.postCodePart.toLocaleUpperCase(),
        text: (postcode.postCodePart + ' (' + postcode.total + ')').toLocaleUpperCase(),
        checked: true,
      };
    });
    transformedPostcodes = _.sortBy(transformedPostcodes, ['value']);

    return [
      transformedPostcodes,
      courtYeld,
    ];
  };

  // Enum emulation for types of days
  module.exports.dayTypes = {
    'BUSINESS_DAY': 'BUSINESS_DAY',
    HOLIDAY: 'HOLIDAY',
    WEEKEND: 'WEEKEND',
  };

  module.exports.jurorDigitalPath = {
    inbox: false,
    pending: false,
    completed: false,
    search: true,
    'new-replies': true,
    staff: true,
  };

  module.exports.membersRows = function(membersList, namedRoutes) {
    var list = []
      , jurorRecordUrl;

    membersList.forEach(function(member) {
      jurorRecordUrl = namedRoutes.build('juror-record.overview.get', {
        jurorNumber: member.jurorNumber,
      });

      list.push([{
        html: '<a href="' + jurorRecordUrl + '" class="govuk-link">' + member.jurorNumber + '</a>',
        attributes: {
          'data-sort-value': member.jurorNumber,
        },
      },
      {
        text: capitalizeFully(member.firstName),
        attributes: {
          'data-sort-value': member.firstName,
        },
      },
      {
        text: capitalizeFully(member.lastname),
        attributes: {
          'data-sort-value': member.lastname,
        },
      },
      {
        text: member.postCode,
        attributes: {
          'data-sort-value': member.postCode,
        },
      },
      {
        text: member.owner,
        attributes: {
          'data-sort-value': member.owner,
        },
      },
      {
        text: member.status,
        attributes: {
          'data-sort-value': member.status,
        },
      }]);
    });

    return list;
  };

  module.exports.transformMembers = function(members) {
    var list = [];

    members.forEach(function(member) {
      list.push([
        {
          html: '<a href="#" class="govuk-link">' + member.jurorNumber + '</a>',
          attributes: {
            'data-sort-value': member.jurorNumber,
          },
        },
        {
          text: capitalizeFully(member.firstName),
          attributes: {
            'data-sort-value': member.firstName,
          },
        },
        {
          text: capitalizeFully(member.lastName),
          attributes: {
            'data-sort-value': member.lastName,
          },
        },
        {
          text: member.postCode,
          attributes: {
            'data-sort-value': member.postCode,
          },
        },
      ]);
    });

    return list;
  };

  // need a quick dirty check on a juror number
  // it needs to be a number and 9 ints long
  module.exports.isJurorNumber = function(jurorNumber) {
    return jurorNumber.length === 9 && !isNaN(jurorNumber);
  };

  /**
  *
  * @param {number} totalResults the number of results to calculate how many pages
  * @param {number} currentPage the current page the user is visiting
  * @param {string} url the current page url
  * @returns {object} The pagination object for the pagination component
  */
  module.exports.paginationBuilder = function(totalResults, currentPage, url) {
    const constants = modUtils.constants;

    var pageItems = []
      , totalPages = Math.ceil(totalResults / constants.PAGE_SIZE)
      , routePart = url.split('?')[0]
      , params = new URLSearchParams(url.split('?')[1] || '')
      , previousLink
      , nextLink
      , pageItem
      , i;

    // if the user navigates onto the page that needs pagination there won't be an &page=x parameter yet
    // so we need to add one on the list of params to then workout the urls
    if (!params.has('page')) {
      params.append('page', 1);
    }

    for (i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || i >= +currentPage - 1 && i <= +currentPage + 1) {
        params.set('page', i);
        pageItem = {
          number: i,
          href: routePart + '?' + params.toString(),
          current: +currentPage === i,
        };
        pageItems.push(pageItem);
      }
    }

    if (pageItems.length > 1) {
      if (pageItems[1].number - pageItems[0].number > 1) {
        pageItems.splice(1, 0, { ellipsis: true });
      }

      if (pageItems[pageItems.length - 1].number - pageItems[pageItems.length - 2].number > 1) {
        pageItems.splice(-1, 0, { ellipsis: true });
      }
    }

    if (+currentPage > 1) {
      params.set('page', +currentPage - 1);
      previousLink =  routePart + '?' + params.toString();
    }

    if (+currentPage < totalPages) {
      params.set('page', +currentPage + 1);
      nextLink =  routePart + '?' + params.toString();
    }

    return {
      prev: previousLink,
      next: nextLink,
      items: pageItems,
    };
  };

  module.exports.hash = function(string) {
    var hash = crypto.createHash('sha256');

    return hash.update(string).digest('hex');
  };

  module.exports.checkConvertArray = function(arr) {
    if ((typeof arr !== 'undefined') && !Array.isArray(arr)) {
      return [arr];
    } else if (typeof arr === 'undefined') {
      return [];
    }
    return arr;
  };

  module.exports.resolveDateFormat = function(dateStr) {
    var pattern1 = /(\d{1,2}\/)(\d{1,2}\/)(\d{4})/g
      , pattern2 = /(\d{4}\/)(\d{1,2}\/)(\d{1,2})/g
      , pattern3 = /(\d{4}-)(\d{1,2}-)(\d{1,2})/g;

    if (pattern1.test(dateStr)) {
      return 'DD/MM/YYYY';
    }

    if (pattern2.test(dateStr)) {
      return 'YYYY/MM/DD';
    }

    if (pattern3.test(dateStr)) {
      return 'YYYY-MM-DD';
    }

    return null;
  };

  module.exports.opticReferenceRedirectUrl = function(jurorNumber, namedRoutes, replyType) {
    var targetUrlMapping = {
      paper: 'response.paper.details.get',
      digital: 'response.detail.get',
    };

    return namedRoutes.build(targetUrlMapping[replyType], {
      id: jurorNumber,
      type: replyType,
    });
  };

  module.exports.resolveReplyStatus = function(status) {
    if (status === 'Closed') return 'Completed';

    return status;
  };

  // probably need to map something in case description is a single letter 'C' or 'B' or 'M'... whatever
  module.exports.resolveProcessingOutcome = function(status, rejected, description) {
    if (status === 'Responded' && rejected === 'Y') {
      return '<span class="mod-flex mod-items-center mod-gap-x-2">Excusal refused ('
        + description.toLowerCase() + ') <div class="icon mod-icon-urgent"></div></span>';
    }

    if (status === 'Excused') {
      return 'Excusal granted (' + description.toLowerCase() + ')';
    }

    if (status === 'Deferred') {
      return 'Deferral granted (' + description.toLowerCase() + ')';
    }

    if (status === 'Disqualified') {
      return 'Disqualified (' + description.toLowerCase() + ')';
    }

    if (status === 'Responded') {
      return status;
    }

    return '-';
  };

  module.exports.resolveProcessedBannerMessage = function(jurorStatus, options) {
    if (jurorStatus === 'Responded') {
      if (options.isExcusal) {
        return 'Excusal refused';
      }
      if (options.isDeferral) {
        return 'Deferral refused';
      }
    }

    if (jurorStatus === 'Excused' && options.isDeceased) {
      return 'Deceased';
    }

    if (jurorStatus === 'Excused') {
      return 'Excusal granted';
    }

    if (jurorStatus === 'Deferred') {
      return 'Deferral granted';
    }

    return jurorStatus;
  };

  module.exports.dateDifference = function(date1, date2, timeUnit) {
    var unit = timeUnit;

    if (!timeUnit) {
      unit = 'years';
    }
    return moment(date1, 'DD/MM/YYYY').diff(moment(date2, 'DD/MM/YYYY'), unit);
  };

  module.exports.isLateSummons = function(startDate) {
    return moment(startDate, 'YYYY-MM-DD').isBefore(new Date(), 'YYYY-MM-DD');
  };

  module.exports.getJurorStatus = function(statusInt) {
    switch (statusInt) {
    case 1:
      return 'Summoned';
    case 2:
      return 'Responded';
    case 3:
      return 'Panel';
    case 4:
      return 'Juror';
    case 5:
      return 'Excused';
    case 6:
      return 'Disqualified';
    case 7:
      return 'Deferred';
    case 8:
      return 'Reassigned';
    case 10:
      return 'Transferred';
    case 11:
      return 'Additional info';
    case 12:
      return 'Failed to attend';
    case 13:
      return 'Completed';
    }
  };

  module.exports.padTimeForApi = function(time) {
    let [hour, minute] = time.split(':');

    if (hour.toString().length === 1) {
      hour = `0${hour}`;
    }
    if (minute.toString().length === 1) {
      minute = `0${minute}`;
    }

    return `${hour}:${minute}`;
  };

  module.exports.convertTimeToHHMM = function(hour, minute, period) {
    let convertedHours = parseInt(hour, 10);

    if (period.toLowerCase() === 'pm' && convertedHours !== 12) {
      convertedHours += 12;
    } else if (period.toLowerCase() === 'am' && convertedHours === 12) {
      convertedHours = 0;
    }

    const formattedHours = convertedHours.toString().padStart(2, '0');
    const formattedMinutes = minute.toString().padStart(2, '0');

    return `${formattedHours}:${formattedMinutes}`;
  };

  module.exports.buildMovementProblems = function(data) {
    if (data.unavailableForMove.length){
      let unavailableReasons = {ageIneligible: [], invalidStatus: [], noActiveRecord: []};
      const reasons = data.unavailableForMove.reduce((accumulator, currentValue) => {
        let jurorDetails = {
          jurorNumber: currentValue.jurorNumber,
          firstName: currentValue.firstName || currentValue['first_name'],
          lastName: currentValue.lastname || currentValue['last_name'],
        };

        if (currentValue.failureReason.includes('maximum age')){
          accumulator.ageIneligible.push(jurorDetails);
        } else if (currentValue.failureReason.includes('active record')){
          accumulator.noActiveRecord.push(jurorDetails);
        } else if (currentValue.failureReason.includes('Invalid Status')){
          jurorDetails.status = currentValue.failureReason.slice(currentValue.failureReason.indexOf(':') + 2);
          accumulator.invalidStatus.push(jurorDetails);
        }
        return accumulator;
      }
        , unavailableReasons);

      return reasons;
    }
  };

  module.exports.splitPostCode = (postcode) => {
    const digit = postcode.match(/\d/g).pop();
    const index = postcode.lastIndexOf(digit);
    const part = postcode.slice(0, index);

    return part.trim();
  };

  module.exports.getLetterIdentifier= function(pageType){
    switch (pageType){
    case 'initial-summons':
      return 'Initial summons';
    case 'paper-packs-sent':
      return 'Paper packs sent';
    case 'summons-reminders':
      return 'Summons reminders';
    case 'further-information':
      return 'Requests for further information';
    case 'confirmation':
      return 'Confirmation letters';
    case 'deferral-granted':
      return 'Deferral granted letters';
    case 'deferral-refused':
      return 'Deferral refused letters';
    case 'excusal-granted':
      return 'Excusal granted letters';
    case 'excusal-refused':
      return 'Excusal refused letters';
    case 'postponement':
      return 'Postponement letters';
    case 'withdrawal':
      return 'Withdrawal letters';
    case 'show-cause':
      return 'Show cause letters';
    case 'certificate-attendance':
      return 'Certificates of attendance';
    case 'failed-to-attend':
      return 'Failed to attend letters';
    default: return '';
    }
  };

  module.exports.LetterType = {
    'initial-summons': 'SUMMONS',
    'paper-packs-sent': 'RESPONSE',
    'summons-reminders': 'SUMMONED_REMINDER',
    'further-information': 'INFORMATION',
    'confirmation': 'CONFIRMATION',
    'deferral-granted': 'DEFERRAL_GRANTED',
    'deferral-refused': 'DEFERRAL_REFUSED',
    'excusal-granted': 'EXCUSAL_GRANTED',
    'excusal-refused': 'EXCUSAL_REFUSED',
    'postponement': 'POSTPONED',
    'withdrawal': 'WITHDRAWAL',
    'show-cause': 'SHOW_CAUSE',
    'certificate-attendance': 'CERTIFICATE_OF_ATTENDANCE',
    'failed-to-attend': 'FAILED_TO_ATTEND',
  };

  module.exports.formatLetterDate = function(date, format, welsh) {
    const _moment = moment(date);

    if (welsh) {
      return _moment.locale('cy').format(format);
    }

    return _moment.format(format);
  };

  /**
  * Recursively calls the function to replace each key,
    if objects are contained within an array it replaces these too
    looping through until every object key is replaced using the string conversion function
  * @param {object} obj the object that you want to convert keys for
  * @param {function} getNewKey the string conversion function to change keys by
                      (i.e. filters (capitialise(),...) or lodash string conversion methods (_.toCamelCase(),...))
  * @returns {object} the given object with all its keys replaced using the supplied string conversion function
    @example
    * // returns {
          ID: 1,
          'A B C': { 'D E F': { GHI: 'ghi', JKL: 'jkl' } },
          MNO: [ { ONM: 'onm' }, { NOM: 'nom' } ],
          'P Q R': 'pqr',
          STU: { VWX: 'vwx', Y: { Z: 'z' } },
        }
    * modUtils.replaceAllObjKeys({
        id: 1,
        'a b C': { 'd e f': { ghi: 'ghi', jkL: 'jkl' } },
        mno: [ { onm: 'onm' }, { nOm: 'nom' } ],
        'p q r': 'pqr',
        Stu: { vwx: 'vwx', y: { Z: 'z' }},
      }, capitalise);
  */
  const replaceAllObjKeys = (obj, getNewKey) => {
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        replaceAllObjKeys(obj[i], getNewKey);
      }
    } else if (typeof obj === 'object') {
      // eslint-disable-next-line guard-for-in
      for (const key in obj) {
        const newKey = getNewKey(key);

        obj[newKey] = obj[key];
        if (key !== newKey) {
          delete obj[key];
        }
        replaceAllObjKeys(obj[newKey], getNewKey);
      }
    }

    return obj;
  };

  module.exports.replaceAllObjKeys = replaceAllObjKeys;

  const snakeToCamel = (item) => item.split('_').reduce((prev, curr) => prev + curr[0].toUpperCase() + curr.slice(1));

  const mapSnakeToCamel = (object) => {
    if (typeof object !== 'object' || object === null || Array.isArray(object)) {
      return object;
    }
    const headers = object['_headers'];
    const transformed = replaceAllObjKeys(_.omit(object, ['_headers']), snakeToCamel);
    if (headers) {
      return {
        '_headers': headers,
        ...transformed,
      };
    } else {
      return transformed;
    }
  };

  module.exports.snakeToCamel = snakeToCamel;
  module.exports.mapSnakeToCamel = mapSnakeToCamel;

  const camelToSnake = (item) => item.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();

  const mapCamelToSnake = (object) => replaceAllObjKeys(_.cloneDeep(object), camelToSnake);

  module.exports.camelToSnake = camelToSnake;
  module.exports.mapCamelToSnake = mapCamelToSnake;

  module.exports.messagingCodes = {
    'reminder-to-attend': 'REMIND_TO_ATTEND',
    'failed-to-attend': 'FAILED_TO_ATTEND_COURT',
    'attendance-date-time-changed': 'ATTENDANCE_DATE_AND_TIME_CHANGED_COURT',
    'attendance-time-changed': 'ATTENDANCE_TIME_CHANGED_COURT',
    'complete-attended': 'COMPLETE_ATTENDED_COURT',
    'complete-not-needed': 'COMPLETE_NOT_NEEDED_COURT',
    'next-attendance-date': 'NEXT_ATTENDANCE_DATE_COURT',
    'on-call': 'ON_CALL_COURT',
    'please-contact': 'PLEASE_CONTACT_COURT',
    'delayed-start': 'DELAYED_START_COURT',
    'selection': 'SELECTION_COURT',
    'bad-weather': 'BAD_WEATHER_COURT',
    'check-inbox': 'CHECK_INBOX_COURT',
    'bring-lunch': 'BRING_LUNCH_COURT',
    'excused': 'EXCUSED_COURT',
    'sentencing-invite': 'SENTENCING_INVITE_COURT',
    'sentencing-date': 'SENTENCING_DATE_COURT',
  };

  module.exports.messagingTitles = {
    'reminder-to-attend': 'Reminder to attend',
    'failed-to-attend': 'Failed to attend',
    'attendance-date-time-changed': 'Attendance date and time changed',
    'attendance-time-changed': 'Attendance time changed',
    'complete-attended': 'Complete juror - attended',
    'complete-not-needed': 'Complete juror - not needed',
    'next-attendance-date': 'Next due at court date',
    'on-call': 'On call',
    'please-contact': 'Ask juror to contact court',
    'delayed-start': 'Delayed start',
    'selection': 'Selected for panel',
    'bad-weather': 'Bad weather',
    'check-inbox': 'Check email',
    'bring-lunch': 'Bring lunch',
    'excused': 'Excused',
    'sentencing-invite': 'Sentencing invite',
    'sentencing-date': 'Sentencing date',
    'export-contact-details': 'Export contact details',
  };

  module.exports.mapAdminToPoolRequestCourts = (adminCourts) => {
    modUtils.replaceAllObjKeys(adminCourts, _.camelCase);

    return adminCourts.map((court) => {
      return {
        locationName: court.courtName,
        locationCode: court.locCode,
        courtType: court.courtType,
      };
    });
  };

  module.exports.setPreviousWorkingDay = (date) => {
    const dayOfWeek = date.getDay();

    switch (dayOfWeek) {
    case 1:
      date.setDate(date.getDate() - 3);
      break;
    case 0:
      date.setDate(date.getDate() - 2);
      break;
    default:
      date.setDate(date.getDate() - 1);
      break;
    }

    return date;
  };

  module.exports.makeManualError = (source, message) => ({
    [source]: [{
      summary: message,
      details: message,
    }],
  });

  module.exports.getCurrentActiveCourt = (req, { poolNumber, currentOwner }) => {
    if (currentOwner === '400' && isBureauUser(req)) {
      return poolNumber.substring(0, 3);
    }

    if (currentOwner !== '400' && req.session.authentication.locCode === '400') {
      return currentOwner;
    }

    return req.session.authentication.locCode;
  };

  // Checks if any array (including nested arrays) are empty
  module.exports.checkIfArrayEmpty = (array) => {
    return Array.isArray(array) && (array.length == 0 || array.every(modUtils.checkIfArrayEmpty));
  }
  module.exports.toReplyMethod = (replyMethod) => {
    const types = {
      'PAPER': 'PAPER',
      'DIGITAL': 'DIGITAL',
      'RESPONSE N/A': 'NONE'
    };
    const foundReplyMethod = types[replyMethod.toUpperCase()];
    return foundReplyMethod ? foundReplyMethod : 'NONE';
  }

  module.exports.extractDataAndHeadersFromResponse = (responseName = 'response') => (data) => { 
    const headers = data._headers;
    delete data._headers

    return {
      headers,
      [responseName]: replaceAllObjKeys(data, _.camelCase),
    }; 
  }

    /**
   * Checks if today is the first working day of the month
   * @returns {boolean} true if today is the first working day, false otherwise
   */
  module.exports.isFirstWorkingDayOfMonth = () => {
    const today = moment();
    const firstDayOfMonth = moment().startOf('month');
    
    let firstWorkingDay = firstDayOfMonth.clone();
    
    // Skip weekends (Saturday = 6, Sunday = 0)
    while (firstWorkingDay.day() === 0 || firstWorkingDay.day() === 6) {
      firstWorkingDay.add(1, 'day');
    }

    return firstWorkingDay.format('YYYY-MM-DD') === today.format('YYYY-MM-DD');
  };

  module.exports.generateReportSelectMonths = (noMonths = 12) => {
    const months = [];
    let d = new Date();

    d.setDate(1);
    for (let i=0; i<noMonths; i++) {
      months.push({
        value: dateFilter(d, null, 'yyyy-MM-DD'),
        text: dateFilter(d, null, 'MMMM yyyy'),
      });
      d.setMonth(d.getMonth() - 1);
    }

    return months;
  };

  const stripPrefixes = (phoneNumber) => {
    let strippedPhoneNumber = phoneNumber;

    if (strippedPhoneNumber.slice(0, 2) === '44') {
      strippedPhoneNumber = strippedPhoneNumber.slice(2);
    } else if (strippedPhoneNumber.slice(0, 3) === '+44') {
      strippedPhoneNumber = strippedPhoneNumber.slice(3);
    } else if (strippedPhoneNumber.slice(0, 4) === '0044') {
      strippedPhoneNumber = strippedPhoneNumber.slice(4);
    }

    strippedPhoneNumber = strippedPhoneNumber.replace(/\s/g, '').replace(/[()-]/g, '');

    if (strippedPhoneNumber.slice(0, 1) !== '0') {
      strippedPhoneNumber = '0' + strippedPhoneNumber;
    }

    return strippedPhoneNumber;
  };

  module.exports.stripPrefixes = stripPrefixes;

  module.exports.stripSpacesFromPhoneNumbersInBody = (req) => {
    Object.keys(req.body).forEach((key) => {
      if (key.toLowerCase().includes('phone') && typeof req.body[key] === 'string' && req.body[key] !== '' && req.body[key] !== null) {
        req.body[key] = stripPrefixes(req.body[key]);
      }
    });
  }

  const validateQueryParam = (req, res, paramString, options) => {

    const [paramName = '', paramValue = ''] = paramString.replace('?', '').split('=');

    let err = {
      "error": {
        "code": "400 - Bad Request",
        "message": "validateQueryParam() - Invalid parameter: " + paramName + " value: " + paramValue
      }
    }
    let isParamValid = false;

    switch (paramName.toLowerCase()) {
      case 'jurornumber':
        isParamValid= validateJurorNumber(paramValue);
        break;
      case 'poolnumber':
        isParamValid = validatePoolNumber(paramValue);
        break;
      case 'loccode':
        isParamValid = validateLocationCode(paramValue);
        break;
      case 'trialnumber':
        isParamValid = validateTrialNumber(paramValue);
        break;
       case 'isactive':
        isParamValid = ['true', 'false'].includes(paramValue.toLowerCase());
        break;
      case 'date':
        isParamValid = validateDate(paramValue, options?.dateFormat || 'YYYYMMDD');
        break;
      case 'dates':
        isParamValid = validateDates(paramValue);
        break;
      case 'status':
        isParamValid = validateStatus(paramValue, options?.statusType);
        break;
      case 'action':
        isParamValid = ['fix', 'new'].includes(paramValue);
        break;
      case 'deferralreason':
        isParamValid = validateDeferralReason(paramValue);
        break;
      case 'courtsearch':
        isParamValid = /^[a-z0-9]+$/i.test(paramValue);
        break;
      case 'electoralregisterstatus':
        isParamValid = ['not-uploaded', 'uploaded', 'all'].includes(paramValue);
        break;
      case 'electoralregisterlocalauthorityfilter':
        isParamValid = /^\d{3}$/.test(paramValue);
        break;
      case 'electoralregistersortby':
        isParamValid = ['localAuthorityName', 'uploadStatus', 'lastUploadDate'].includes(paramValue);
        break;
      case 'electoralregistersortorder':
        isParamValid = ['ascending', 'descending'].includes(paramValue);
        break;
      case 'electoralregisteraction':
        isParamValid = ['send-reminder', 'mark-email-delivered'].includes(paramValue);
        break;
      default:
        isParamValid = false;
    }

    if (isParamValid) {
      return encodeURIComponent(paramValue);
    }

    // If the query string parameter is unknown or fails validation, display error on generic error page
    res.render('./_errors/generic', { err: err });
    return null;
  };

  const validateJurorNumber = (paramValue) => {
    return paramValue.trim().length === 9
        && paramValue.split('').every(character => character >= '0' && character <= '9');
  };

  const validatePoolNumber = (paramValue) => {
    return paramValue.trim().length === 9
        && paramValue.split('').every(character => character >= '0' && character <= '9');
  };

  const validateLocationCode = (paramValue) => {
    return paramValue.length === 3
        && paramValue.split('').every(character => character >= '0' && character <= '9');
  };

  const validateTrialNumber = (paramValue) => {
    return paramValue.length > 0
        && paramValue.length <= 16
        && paramValue.split('').every(character => {
          const isDigit = character >= '0' && character <= '9';
          const isUppercaseChar = character >= 'A' && character <= 'Z';

          return isDigit || isUppercaseChar;
        });
  };

  const validateDate = (paramValue, dateFormat) => {
    return moment(paramValue, dateFormat, true).isValid();
  };

  const validateDeferralReason = (paramValue) => {
    return /^[A-Z0-9]$/.test(paramValue);
  };

  const validateDates = (paramValue) => {
    const dates = paramValue.split(',');

    return dates.length > 0
        && dates.every(date => moment(date, 'YYYY-MM-DD', true).isValid());
  };

  const validateStatus = (paramValue, statusType = 'expenses') => {
    const validStatuses = {
      expenses: ['for-approval', 'approved', 'for-reapproval', 'draft'],
    };
    return validStatuses[statusType].includes(paramValue);
  };

  module.exports.validateQueryParam = validateQueryParam

})();
