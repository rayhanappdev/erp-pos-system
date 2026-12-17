'use strict';

const { createApp } = require('./app');
const env = require('./config/env');

const server = createApp();

server.listen(env.port, env.host, () => {
  console.log(`ERP + POS System running at http://localhost:${env.port}`);
  console.log('Demo logins: admin@erppos.bd / admin123  |  cashier@erppos.bd / cashier123');
});
