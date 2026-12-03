'use strict';

require('dotenv').config();
const { buildApp } = require('./server');
const { connect } = require('./db/connection');

const PORT = Number(process.env.PORT) || 4000;

async function main() {
  await connect(process.env.MONGODB_URI);
  const app = buildApp(process.env);
  app.listen(PORT, () => {
    console.log(`MessMacros API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
