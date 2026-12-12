// Точка входу: читає аргументи командного рядка і запускає сервер.
const express = require('express');
const { parseArgs } = require('./config');

const { host, port, cacheDir } = parseArgs();

const app = express();
app.listen(port, host, () => {
  console.log(`Server is running at http://${host}:${port}`);
  console.log(`Photos directory: ${cacheDir}`);
});
