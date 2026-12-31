FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# In compose the API is reachable as the service name "api" on port 8000.
ENV API_PROXY_TARGET=http://api:8000
EXPOSE 18038

CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "18038"]
