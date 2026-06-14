FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/user-service/package*.json ./services/user-service/
RUN cd shared && npm install --omit=dev
RUN cd services/user-service && npm install --omit=dev
COPY services/user-service/server.js ./services/user-service/

WORKDIR /app/services/user-service
EXPOSE 3002
CMD ["node", "server.js"]
