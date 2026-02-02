import { pino } from "pino";
import env from "./env.js";

const isDev = env.NODE_ENV === "development";

export const logger = pino({
  level: env.LOG_LEVEL,
  ...(isDev && {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
      },
    },
  }),
  redact: {
    paths: ["req.headers.authorization", "res.body.password", "user.email"],
    censor: "****",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Creates a child logger tagged with a module name.
// Usage: const logger = createModuleLogger("auth");
export const createModuleLogger = (module: string) => logger.child({ module });
