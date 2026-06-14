FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/cart-service/package*.json ./services/cart-service/
RUN cd shared && npm install --omit=dev
RUN cd services/cart-service && npm install --omit=dev
COPY services/cart-service/server.js ./services/cart-service/

WORKDIR /app/services/cart-service
EXPOSE 3004
CMD ["node", "server.js"]
