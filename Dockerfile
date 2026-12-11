FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci

COPY client ./client
RUN npm run build -w client

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci --omit=dev

COPY server ./server
COPY --from=build /app/client/dist ./client/dist

EXPOSE 4000
# Apply the schema and create the demo account once; restarts keep existing data.
CMD ["sh", "-c", "npm run db:migrate && npm run db:seed -w server -- --if-empty && npm start"]
