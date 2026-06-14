FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/auth-service/package*.json ./services/auth-service/
RUN cd shared && npm install --omit=dev
RUN cd services/auth-service && npm install --omit=dev
COPY services/auth-service/server.js ./services/auth-service/

WORKDIR /app/services/auth-service
EXPOSE 3001
CMD ["node", "server.js"]
