# 1) Compilar Angular
FROM node:24-alpine AS compilacion
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# 2) Servir con nginx (y reenviar /api al backend)
FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilacion /app/dist/Frontend/browser /usr/share/nginx/html
EXPOSE 80
