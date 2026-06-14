FROM node:18-alpine

WORKDIR /app
COPY shared ./shared
COPY services/review-service/package*.json ./services/review-service/
RUN cd shared && npm install --omit=dev
RUN cd services/review-service && npm install --omit=dev
COPY services/review-service/server.js ./services/review-service/

WORKDIR /app/services/review-service
EXPOSE 3009
CMD ["node", "server.js"]
