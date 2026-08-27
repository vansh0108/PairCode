FROM node:20-alpine
WORKDIR /app

COPY package.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY prisma ./prisma
RUN npm install

COPY server ./server
WORKDIR /app/server
RUN npx prisma generate --schema ../prisma/schema.prisma

EXPOSE 4000
CMD ["npm", "run", "start"]
