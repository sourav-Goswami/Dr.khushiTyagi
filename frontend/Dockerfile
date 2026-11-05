# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- serve ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
# Stamped into the (never cached) page here, not into the bundle, so JS and CSS keep their hashes between deploys.
ARG BUILD_NUMBER=dev
ARG BUILD_SHA=dev
ARG BUILD_TIME=
RUN sed -i -e "s|__BUILD_NUMBER__|$BUILD_NUMBER|" -e "s|__BUILD_SHA__|$BUILD_SHA|" -e "s|__BUILD_TIME__|$BUILD_TIME|" /usr/share/nginx/html/index.html
EXPOSE 80
