FROM node:18-alpine

WORKDIR /app
COPY services/api-gateway/package*.json ./services/api-gateway/
RUN cd services/api-gateway && npm install --omit=dev
COPY services/api-gateway/server.js ./services/api-gateway/

WORKDIR /app/services/api-gateway
EXPOSE 3000
CMD ["node", "server.js"]
