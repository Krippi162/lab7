// Express-застосунок: усі маршрути з таблиці API.
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const yaml = require('js-yaml');
const { items } = require('./db');
const { createUpload, checkSavedPhoto, removePhoto, BadRequest } = require('./photos');

function createApp({ cacheDir }) {
  const app = express();
  const upload = createUpload(cacheDir);
  const publicDir = path.join(__dirname, '..', 'public');

  // ---------- Допоміжні функції ----------

  // Простий журнал запитів: видно в docker compose logs
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`);
    });
    next();
  });

  // Повне посилання на фото (http://host:port/inventory/1/photo)
  const photoUrl = (req, id) => `${req.protocol}://${req.get('host')}/inventory/${id}/photo`;

  // Перетворення рядка БД у відповідь API
  const toJson = (req, row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    photo: row.photo_file ? photoUrl(req, row.id) : null,
  });

  // id має бути додатнім цілим числом
  function parseId(raw) {
    const id = Number(raw);
    if (!/^\d+$/.test(String(raw).trim()) || !Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      throw new BadRequest('ID має бути додатним цілим числом');
    }
    return id;
  }

  function notFound(res) {
    return res.status(404).json({ error: 'Річ з таким ID не знайдено' });
  }

  // Відповідь 405 з заголовком Allow для неправильного методу на існуючому шляху
  const methodNotAllowed = (allowed) => (req, res) => {
    res.set('Allow', allowed.join(', '));
    res.status(405).json({ error: `Метод ${req.method} не дозволений. Дозволені: ${allowed.join(', ')}` });
  };

  // ---------- HTML-форми ----------

  app.route('/RegisterForm.html')
    .get((req, res) => res.sendFile(path.join(publicDir, 'RegisterForm.html')))
    .all(methodNotAllowed(['GET']));

  app.route('/SearchForm.html')
    .get((req, res) => res.sendFile(path.join(publicDir, 'SearchForm.html')))
    .all(methodNotAllowed(['GET']));
  // ---------- 1. Реєстрація (multipart/form-data) ----------

  app.route('/register')
    .post(upload.single('photo'), async (req, res) => {
      const body = req.body ?? {};
      const name = typeof body.inventory_name === 'string' ? body.inventory_name.trim() : '';
      const description = typeof body.description === 'string' ? body.description.trim() : '';

      if (!name) {
        // Без імені реєстрація не відбувається — прибираємо завантажений файл
        if (req.file) await removePhoto(cacheDir, req.file.filename);
        throw new BadRequest("Поле inventory_name (ім'я речі) є обов'язковим");
      }

      let photo = { file: null, mime: null };
      if (req.file) photo = await checkSavedPhoto(cacheDir, req.file);

      const row = await items.create(name, description || null, photo.file, photo.mime);
      res.status(201).location(`/inventory/${row.id}`).json(toJson(req, row));
    })
    .all(methodNotAllowed(['POST']));

  // ---------- 2. Список усіх речей ----------

  app.route('/inventory')
    .get(async (req, res) => {
      const rows = await items.findAll();
      res.json(rows.map((r) => toJson(req, r)));
    })
    .all(methodNotAllowed(['GET']));

  // ---------- 3. Одна річ: отримати ----------

  // ---------- 3, 4, 7. Одна річ: отримати / змінити / видалити ----------

  app.route('/inventory/:id')
    .get(async (req, res) => {
      const row = await items.findById(parseId(req.params.id));
      if (!row) return notFound(res);
      res.json(toJson(req, row));
    })
    .patch(express.json(), async (req, res) => {
      const id = parseId(req.params.id);
      if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Очікується Content-Type: application/json' });
      }
      const body = req.body ?? {};
      const { name, description } = body;

      if (name === undefined && description === undefined) {
        throw new BadRequest('Потрібно передати name і/або description');
      }
      if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
        throw new BadRequest('name має бути непорожнім рядком');
      }
      if (description !== undefined && description !== null && typeof description !== 'string') {
        throw new BadRequest('description має бути рядком');
      }

      const row = await items.updateText(
        id,
        name === undefined ? null : name.trim(),
        description === undefined ? null : description
      );
      if (!row) return notFound(res);
      res.json(toJson(req, row));
    })
    .delete(async (req, res) => {
      const row = await items.remove(parseId(req.params.id));
      if (!row) return notFound(res);
      await removePhoto(cacheDir, row.photo_file);
      res.status(204).end();
    })
    .all(methodNotAllowed(['GET', 'PATCH', 'DELETE']));

  // ---------- 5, 6. Фото речі: отримати / замінити ----------

  app.route('/inventory/:id/photo')
    .get(async (req, res) => {
      const row = await items.findById(parseId(req.params.id));
      if (!row) return notFound(res);
      if (!row.photo_file) return res.status(404).json({ error: 'У цієї речі немає фото' });
      // Правильний Content-Type + inline => браузер показує картинку, а не завантажує
      res.type(row.photo_mime);
      res.set('Content-Disposition', 'inline');
      res.sendFile(path.join(cacheDir, row.photo_file));
    })
    .put(upload.single('photo'), async (req, res) => {
      const id = parseId(req.params.id);
      if (!req.file) throw new BadRequest('Потрібно надіслати файл у полі photo (multipart/form-data)');

      const existing = await items.findById(id);
      if (!existing) {
        await removePhoto(cacheDir, req.file.filename);
        return notFound(res);
      }

      const photo = await checkSavedPhoto(cacheDir, req.file);
      const row = await items.updatePhoto(id, photo.file, photo.mime);
      // Старе фото більше не потрібне — видаляємо
      await removePhoto(cacheDir, existing.photo_file);
      res.json(toJson(req, row));
    })
    .all(methodNotAllowed(['GET', 'PUT']));
  // ---------- 8. Пошук за ID (SearchForm.html, GET + query string) ----------

  app.route('/search')
    .get(async (req, res) => {
      const id = parseId(req.query.id ?? '');
      const row = await items.findById(id);
      if (!row) return notFound(res);

      const result = toJson(req, row);
      // Неувімкнений checkbox браузер не надсилає взагалі, увімкнений — includePhoto=on
      if (!req.query.includePhoto) delete result.photo;
      res.json(result);
    })
    .all(methodNotAllowed(['GET']));
  // ---------- Swagger UI ----------

  const openapi = yaml.load(fs.readFileSync(path.join(__dirname, '..', 'docs', 'openapi.yaml'), 'utf8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  // ---------- Невідомий шлях ----------

  app.use((req, res) => res.status(404).json({ error: 'Шлях не знайдено' }));

  // ---------- Обробник помилок ----------

  // В Express 5 помилки з async-обробників автоматично потрапляють сюди
  // eslint-disable-next-line no-unused-vars
  app.use(async (err, req, res, next) => {
    if (req.file) await removePhoto(cacheDir, req.file.filename).catch(() => { });

    let status = err.status || err.statusCode || 500;
    let message = err.message;

    if (err.name === 'MulterError') {
      status = 400;
      message = err.code === 'LIMIT_FILE_SIZE' ? 'Фото занадто велике (максимум 5 МБ)' : `Помилка завантаження файлу: ${err.message}`;
    } else if (err.type === 'entity.parse.failed') {
      message = 'Некоректний JSON у тілі запиту';
    }

    if (status >= 500) {
      console.error(err);
      message = 'Внутрішня помилка сервера';
    }
    res.status(status).json({ error: message });
  });

  return app;
}

module.exports = { createApp };
