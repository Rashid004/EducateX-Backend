import express, {
  type Express,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cookieParser from "cookie-parser";
import { logger } from "./config/logger.js";
import helmet from "helmet";
import cors from "cors";
import env from "./config/env.js";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app: Express = express();

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
    };

    if (res.statusCode >= 500) {
      logger.error(logData, `${req.method} ${req.url}`);
    } else if (res.statusCode >= 400) {
      logger.warn(logData, `${req.method} ${req.url}`);
    } else {
      logger.info(logData, `${req.method} ${req.url}`);
    }
    next();
  });
});

// Security Middleware
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN || "*",
    credentials: true,
  }),
);

// Rate Limiting

// Body Parsing
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));
// Cookie Parsing
app.use(cookieParser());

// Error handling middleware
app.use(errorHandler);

// Connect to Database
connectDB();

export default app;
