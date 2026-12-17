'use strict';

/** Simple request logger: METHOD path status duration. */
function logger(req, res) {
  const started = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const ms = Date.now() - started;
    console.log(`${req.method} ${req.url} ${res.statusCode} ${ms}ms`);
  });
}

module.exports = { logger };
