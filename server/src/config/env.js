import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, "../..");
const repoRoot = path.resolve(serverRoot, "..");
const envFileName = process.env.NODE_ENV === "test" ? ".env.test" : ".env";

const envCandidates = [
  path.join(serverRoot, envFileName),
  path.join(repoRoot, envFileName)
];

for (const envPath of envCandidates) {
  dotenv.config({ path: envPath, override: false });
}

const requiredEnv = ["DATABASE_URL", "JWT_SECRET"];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  clientOrigins: [
    process.env.CLIENT_URL ?? "http://localhost:5173",
    ...(process.env.NODE_ENV === "production"
      ? []
      : [
          "http://localhost:5173",
          "http://localhost:5174",
          "http://127.0.0.1:5173",
          "http://127.0.0.1:5174"
        ])
  ],
  judge0Url: process.env.JUDGE0_URL ?? "https://ce.judge0.com",
  judge0ApiKey: process.env.JUDGE0_API_KEY ?? "",
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? ""
};

export default env;
