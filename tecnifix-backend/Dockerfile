FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

USER node
EXPOSE 4000

# Antes de arrancar: migraciones; datos de prueba solo si SEED_DEMO=true; y el
# primer administrador si se definieron ADMIN_EMAIL y ADMIN_PASSWORD.
CMD ["sh", "-c", "node src/database/cli.js migrate && node src/database/cli.js seed && node src/database/cli.js admin && node src/server.js"]
