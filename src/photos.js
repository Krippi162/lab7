// Робота з файлами фотографій: прийом через multer, перевірка вмісту, видалення.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const MAX_SIZE = 5 * 1024 * 1024; // 5 МБ

// Тип файлу визначаємо за першими байтами ("magic bytes"),
// бо Content-Type, який надіслав клієнт, підробити дуже легко.
function detectImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a')) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

class BadRequest extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

function createUpload(cacheDir) {
  const storage = multer.diskStorage({
    destination: cacheDir,
    // Випадкове ім'я: користувач не може підсунути "../" чи перезаписати чужий файл
    filename: (req, file, cb) => cb(null, crypto.randomUUID()),
  });

  return multer({
    storage,
    limits: { fileSize: MAX_SIZE, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new BadRequest('Фото має бути зображенням (jpeg, png, gif, webp)'));
      }
      cb(null, true);
    },
  });
}

// Перевіряє збережений файл за вмістом і додає йому розширення.
// Повертає { file, mime } або кидає 400 (і видаляє файл).
async function checkSavedPhoto(cacheDir, uploaded) {
  const fullPath = path.join(cacheDir, uploaded.filename);
  const handle = await fs.promises.open(fullPath, 'r');
  const head = Buffer.alloc(12);
  await handle.read(head, 0, 12, 0);
  await handle.close();

  const type = detectImageType(head);
  if (!type) {
    await fs.promises.rm(fullPath, { force: true });
    throw new BadRequest('Файл не є зображенням jpeg, png, gif або webp');
  }

  const finalName = uploaded.filename + type.ext;
  await fs.promises.rename(fullPath, path.join(cacheDir, finalName));
  return { file: finalName, mime: type.mime };
}

async function removePhoto(cacheDir, fileName) {
  if (!fileName) return;
  await fs.promises.rm(path.join(cacheDir, fileName), { force: true });
}

module.exports = { createUpload, checkSavedPhoto, removePhoto, BadRequest };
