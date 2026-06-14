FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/inventory-service/package*.json ./services/inventory-service/
RUN cd shared && npm install --omit=dev
RUN cd services/inventory-service && npm install --omit=dev
COPY services/inventory-service/server.js ./services/inventory-service/

WORKDIR /app/services/inventory-service
EXPOSE 3007
CMD ["node", "server.js"]
