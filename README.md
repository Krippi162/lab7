# Сервіс інвентаризації (Лабораторна робота №7)

Express.js 5 + PostgreSQL 16 + Docker. Реєстрація речей (ноутбуки, проектори тощо) з фото, пошук, зміна, видалення.

## Запуск

Потрібні: Git, Docker Desktop (з Docker Compose).

```bash
git clone https://github.com/Krippi162/lab7.git
cd lab7
cp .env.sample .env        # у Windows PowerShell: copy .env.sample .env
# за бажанням змініть паролі в .env
docker compose up --build
```

Сервер: http://localhost:3000

Зупинка: `docker compose down` (дані й фото зберігаються).
Повне очищення разом з даними: `docker compose down --volumes`.

Аргументи командного рядка сервера (усі обов'язкові):

| Аргумент | Опис |
|---|---|
| `-h, --host <host>` | адреса сервера |
| `-p, --port <port>` | порт сервера |
| `-c, --cache <dir>` | директорія для фото (створюється, якщо її немає) |

## Таблиця API

Ресурс — **річ інвентаря** (`/inventory/{id}`), підресурс — **фото речі** (`/inventory/{id}/photo`).

| № | Операція | Метод і шлях | Content-Type запиту | Параметри / тіло | Відповідь (успіх) | Коди помилок |
|---|---|---|---|---|---|---|
| – | Форма реєстрації | `GET /RegisterForm.html` | – | – | 200, `text/html` | 405 |
| – | Форма пошуку | `GET /SearchForm.html` | – | – | 200, `text/html` | 405 |
| 1 | Реєстрація речі | `POST /register` | `multipart/form-data` | `inventory_name`: string, **обов'язк.**; `description`: string, необов'язк.; `photo`: file (jpeg/png/gif/webp, ≤5 МБ), необов'язк. | 201, `application/json` — Item, заголовок `Location` | 400, 405 |
| 2 | Список усіх речей | `GET /inventory` | – | – | 200, `application/json` — масив Item | 405 |
| 3 | Одна річ | `GET /inventory/{id}` | – | `id`: integer ≥ 1 (шлях) | 200, `application/json` — Item | 400, 404, 405 |
| 4 | Зміна імені та/або опису | `PATCH /inventory/{id}` | `application/json` | `name`: string, непорожній; `description`: string; потрібне хоча б одне | 200, `application/json` — Item | 400, 404, 405, 415 |
| 5 | Отримати фото | `GET /inventory/{id}/photo` | – | `id` (шлях) | 200, `image/jpeg` \| `image/png` \| `image/gif` \| `image/webp` | 400, 404, 405 |
| 6 | Замінити фото | `PUT /inventory/{id}/photo` | `multipart/form-data` | `photo`: file, **обов'язк.** | 200, `application/json` — Item | 400, 404, 405 |
| 7 | Видалити річ | `DELETE /inventory/{id}` | – | `id` (шлях) | 204, без тіла | 400, 404, 405 |
| 8 | Пошук за ID (форма) | `GET /search` | – (параметри в query string) | `id`: integer ≥ 1, **обов'язк.**; `includePhoto`: `on`, необов'язк. (checkbox) | 200, `application/json` — Item (поле `photo` лише якщо `includePhoto`) | 400, 404, 405 |

**Item** (`application/json`):

| Поле | Тип | Обов'язкове | Опис |
|---|---|---|---|
| `id` | integer | так | унікальний ID |
| `name` | string | так | ім'я речі |
| `description` | string \| null | так | опис |
| `photo` | string (URL) \| null | так | посилання на фото, напр. `http://localhost:3000/inventory/1/photo` |

**Помилка** — завжди `application/json`: `{ "error": "текст помилки" }`.

**Коди відповідей:**
- `200` — успіх з тілом; `201` — річ створено; `204` — видалено, тіла немає;
- `400` — некоректні дані (немає імені, ID не число, файл не зображення, некоректний JSON);
- `404` — немає речі з таким ID або в речі немає фото, або невідомий шлях;
- `405` — шлях існує, але метод не підтримується (заголовок `Allow` містить дозволені методи);
- `415` — `PATCH` надіслано не в JSON.

## Адреси після запуску

| Що | Адреса |
|---|---|
| Форма реєстрації | http://localhost:3000/RegisterForm.html |
| Форма пошуку | http://localhost:3000/SearchForm.html |
| Усі речі (JSON) | http://localhost:3000/inventory |
| Swagger UI | http://localhost:3000/docs |
| Налагодження (Chrome / Edge) | `chrome://inspect` / `edge://inspect` → localhost:9229 |
| PostgreSQL з хоста | localhost:5433 |

## Тестування

Колекція Postman — `collection.json` (Import → Run). Адреса сервера задана змінною колекції `baseUrl`.
У Settings → General → Working Directory вкажіть папку проєкту, щоб підхопилися тестові файли з `postman/`.

## Структура

```
├── compose.yaml          # сервіси db і app
├── Dockerfile            # образ сервера
├── nodemon.json          # налаштування автоперезапуску
├── db/init.sql           # створення таблиці inventory
├── docs/openapi.yaml     # специфікація для Swagger UI
├── public/               # HTML-форми (RegisterForm.html, SearchForm.html)
├── src/
│   ├── index.js          # точка входу
│   ├── config.js         # аргументи commander
│   ├── db.js             # PostgreSQL (параметризовані запити)
│   ├── photos.js         # завантаження й перевірка фото
│   └── app.js            # маршрути Express
├── postman/              # тестові файли для колекції
├── collection.json       # колекція Postman
└── .env.sample           # приклад налаштувань
```
