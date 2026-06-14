FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/notification-service/package*.json ./services/notification-service/
RUN cd shared && npm install --omit=dev
RUN cd services/notification-service && npm install --omit=dev
COPY services/notification-service/server.js ./services/notification-service/

WORKDIR /app/services/notification-service
EXPOSE 3008
CMD ["node", "server.js"]
