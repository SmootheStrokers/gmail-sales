import express from "express";
import cors from "cors";
import path from "path";
import { config } from "../config.js";
import emailsRouter from "./routes/emails.js";
import digestRouter from "./routes/digest.js";
import runRouter from "./routes/run.js";
import { getStats } from "../db/repository.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // API routes
  app.get("/api/stats", (_req, res) => {
    try {
      res.json(getStats());
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.use("/api/emails", emailsRouter);
  app.use("/api/digest", digestRouter);
  app.use("/api/run", runRouter);

  return app;
}

export function startServer(): void {
  const app = createApp();
  const port = config.server.apiPort;

  app.listen(port, () => {
    console.log(`[Server] API running on http://localhost:${port}`);
    console.log(`[Server] Endpoints:`);
    console.log(`  GET  /api/emails`);
    console.log(`  GET  /api/emails/:id`);
    console.log(`  GET  /api/stats`);
    console.log(`  GET  /api/digest`);
    console.log(`  POST /api/digest`);
    console.log(`  POST /api/run`);
  });
}
