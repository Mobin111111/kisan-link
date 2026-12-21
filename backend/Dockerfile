FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
# Copy prisma folder BEFORE running npm ci so postinstall (prisma generate) works
COPY prisma ./prisma/
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# Copy prisma folder BEFORE running npm ci so postinstall (prisma generate) works
COPY prisma ./prisma/
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
# prisma generate already ran via postinstall; keep migration files for deploy
EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
