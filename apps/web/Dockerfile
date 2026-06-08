# ============================================================
# Naftoon Web Frontend — Production Dockerfile
# Build context: repo root
# docker build -f apps/web/Dockerfile -t naftoon-web .
# ============================================================

FROM nginx:alpine

# Copy static site files
COPY apps/web/index.html apps/web/index-old.html apps/web/sitemap.html /usr/share/nginx/html/
COPY apps/web/chrome.js apps/web/api.js apps/web/config.js /usr/share/nginx/html/
COPY apps/web/styles.css apps/web/styles-inner.css /usr/share/nginx/html/
COPY apps/web/assets /usr/share/nginx/html/assets/
COPY apps/web/pages /usr/share/nginx/html/pages/

# Override config.js with production API URL (relative — proxied by outer nginx)
RUN printf 'window.NAFTOON_CONFIG = { apiUrl: "/api/v1" };\n' > /usr/share/nginx/html/config.js

# Copy nginx config
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
