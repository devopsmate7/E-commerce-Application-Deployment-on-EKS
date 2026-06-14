FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/product-service/package*.json ./services/product-service/
RUN cd shared && npm install --omit=dev
RUN cd services/product-service && npm install --omit=dev
COPY services/product-service/server.js ./services/product-service/

WORKDIR /app/services/product-service
EXPOSE 3003
CMD ["node", "server.js"]
