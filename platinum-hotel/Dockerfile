# Ubuntu 24.04 with Node and the Chromium that prints the PDFs; its version must equal playwright-core in package.json
FROM mcr.microsoft.com/playwright:v1.66.1-noble
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client-16 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# next build reads APP_URL and the action key; the file is mounted for this step only and never stored in the image
RUN --mount=type=secret,id=dotenv,target=/app/.env DATABASE_URL=postgres://build@localhost/build npm run build && mkdir -p /data/storage /data/backups && chown -R pwuser:pwuser /data .next
ENV NODE_ENV=production STORAGE_DIR=/data/storage BACKUP_DIR=/data/backups PORT=3000
USER pwuser
EXPOSE 3000
CMD ["sh", "-c", "npm run db:migrate && npx next start -p ${PORT}"]
