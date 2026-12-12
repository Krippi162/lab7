// Розбір аргументів командного рядка (commander) і створення директорії для фото.
const fs = require('node:fs');
const path = require('node:path');
const { Command } = require('commander');

function parseArgs(argv = process.argv) {
  const program = new Command();

  program
    .name('inventory-service')
    .description('Сервіс інвентаризації')
    // -h за замовчуванням зайнятий під --help, тому довідку залишаємо тільки на --help
    .helpOption('--help', 'показати довідку')
    .requiredOption('-h, --host <host>', 'адреса сервера (наприклад 0.0.0.0)')
    .requiredOption('-p, --port <port>', 'порт сервера (наприклад 3000)')
    .requiredOption('-c, --cache <dir>', 'шлях до директорії з фотографіями')
    .parse(argv);

  const opts = program.opts();

  const port = Number(opts.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    program.error(`error: invalid port "${opts.port}" (очікується ціле число 1–65535)`);
  }

  const cacheDir = path.resolve(opts.cache);
  // Директорія створюється під час запуску, якщо її немає
  fs.mkdirSync(cacheDir, { recursive: true });

  return { host: opts.host, port, cacheDir };
}

module.exports = { parseArgs };
