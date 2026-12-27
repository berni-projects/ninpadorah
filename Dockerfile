# El juego son archivos estaticos: basta con un servidor web.
FROM nginx:alpine
COPY index.html creatures.html NINPHADORAH.html /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js
COPY lib /usr/share/nginx/html/lib
EXPOSE 80
