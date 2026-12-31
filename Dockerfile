FROM node:22-bookworm-slim
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl unzip ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build
ENV HOST=0.0.0.0
ENV PORT=8080
ENV SCRIPTORIUM_DATA=/data
ENV SERVE_WEB=0
EXPOSE 8080
VOLUME /data
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "8080", "--strictPort"]

