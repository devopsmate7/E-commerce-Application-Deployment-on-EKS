FROM nginx:alpine

COPY frontend /usr/share/nginx/html
COPY nginx/ecommerce.docker.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
