'use strict';

/** Round to 2 decimal places (paisa precision), avoiding float drift. */
function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function sum(values) {
  return round2(values.reduce((acc, v) => acc + Number(v || 0), 0));
}

module.exports = { round2, sum };
