// Express-застосунок. Поки що лише каркас: маршрути з'являться в наступних кроках.
const express = require('express');

function createApp() {
  const app = express();

  // Невідомий шлях
  app.use((req, res) => res.status(404).json({ error: 'Шлях не знайдено' }));

  // Обробник помилок
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
  });

  return app;
}

module.exports = { createApp };
