-- Скрипт ініціалізації БД. PostgreSQL виконує його автоматично
-- ЛИШЕ при першому запуску (коли том з даними ще порожній).

CREATE TABLE IF NOT EXISTS inventory (
    id          SERIAL PRIMARY KEY,                              -- унікальний ID, генерується БД
    name        VARCHAR(255) NOT NULL CHECK (btrim(name) <> ''), -- ім'я обов'язкове і не порожнє
    description TEXT,                                            -- опис необов'язковий
    photo_file  VARCHAR(255),                                    -- ім'я файлу фото (NULL = фото немає)
    photo_mime  VARCHAR(50),                                     -- тип фото, напр. image/jpeg
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((photo_file IS NULL) = (photo_mime IS NULL))          -- або обидва поля, або жодного
);
