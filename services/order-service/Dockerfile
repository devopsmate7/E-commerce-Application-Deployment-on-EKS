FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/order-service/package*.json ./services/order-service/
RUN cd shared && npm install --omit=dev
RUN cd services/order-service && npm install --omit=dev
COPY services/order-service/server.js ./services/order-service/

WORKDIR /app/services/order-service
EXPOSE 3005
CMD ["node", "server.js"]
