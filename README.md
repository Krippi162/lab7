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
