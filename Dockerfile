FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html stil.css robots.txt sitemap.xml /usr/share/nginx/html/
COPY gorsel /usr/share/nginx/html/gorsel
COPY js /usr/share/nginx/html/js
COPY lib /usr/share/nginx/html/lib
COPY veri /usr/share/nginx/html/veri
# Kod adreslerine içerik özeti eklenir (/s-<özet>/js/...): tarayıcı eski ve yeni dosyaları karıştıramaz.
RUN cd /usr/share/nginx/html && o=$(find js lib stil.css -type f | sort | xargs cat | md5sum | cut -c1-10) \
 && sed -i -E "s#(src|href)=\"(js/|stil\.css)#\1=\"s-$o/\2#g" index.html && grep -q "s-$o/js/oyun.js" index.html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
