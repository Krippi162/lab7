FROM node:22-alpine

WORKDIR /app

# Спочатку лише package*.json — щоб шар з node_modules кешувався між збірками
COPY package.json package-lock.json ./
RUN npm ci

# Потім решта коду (node_modules, .env, cache не копіюються — див. .dockerignore)
COPY . .

EXPOSE 3000

CMD ["sh", "-c", "node src/index.js --host \"$HOST\" --port \"$PORT\" --cache \"$CACHE_DIR\""]
