FROM node:20-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY prisma ./prisma
RUN npm ci

COPY server ./server
WORKDIR /app/server
RUN DATABASE_URL=postgresql://postgres:postgres@localhost:5432/paircode npx prisma generate --config ../prisma/prisma.config.js --schema ../prisma/schema.prisma

EXPOSE 4000
CMD ["npm", "run", "start"]
