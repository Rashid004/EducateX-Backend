import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

const env = createEnv({
  server: {
    PORT: z.coerce.number().default(3001),
    MONGO_URI: z.string().url(),
    NODE_ENV: z.enum(["development", "production"]).default("development"),

    // CORS (optional for development)
    CORS_ORIGIN: z.string().optional(),

    // Logging
    LOG_LEVEL: z
      .enum(["debug", "info", "warn", "error"])
      .default(process.env.NODE_ENV === "production" ? "warn" : "debug"),
  },
  runtimeEnv: process.env,
});

export default env;
