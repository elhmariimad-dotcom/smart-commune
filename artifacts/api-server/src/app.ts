import express, { type Express, type NextFunction, type Request, type Response } from "express";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Route API introuvable" });
});

app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
  const candidate = error as { name?: string; code?: string; issues?: unknown };
  if (candidate?.code === "LIMIT_FILE_SIZE") {
    req.log.warn("Import file exceeded size limit");
    res.status(400).json({ error: "Le fichier ne doit pas dépasser 10 Mo" });
    return;
  }
  if (candidate?.name === "ZodError") {
    req.log.warn({ issues: candidate.issues }, "Invalid API request");
    res.status(400).json({ error: "Requête invalide", details: candidate.issues });
    return;
  }

  req.log.error({ err: error }, "Unhandled API error");
  res.status(500).json({ error: "Erreur interne du serveur" });
});

export default app;
