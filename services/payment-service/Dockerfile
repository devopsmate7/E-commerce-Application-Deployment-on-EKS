FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/payment-service/package*.json ./services/payment-service/
RUN cd services/payment-service && npm install --omit=dev
COPY services/payment-service/server.js ./services/payment-service/

WORKDIR /app/services/payment-service
EXPOSE 3006
CMD ["node", "server.js"]
