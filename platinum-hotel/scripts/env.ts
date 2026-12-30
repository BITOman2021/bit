import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set. Copy .env.example to .env first."); process.exit(1); }
