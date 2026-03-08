import { Router } from "express";
import { runPipeline } from "../../agent/pipeline.js";
import { getStats } from "../../db/repository.js";

const router = Router();

router.post("/", async (_req, res) => {
  try {
    const result = await runPipeline();
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/stats", (_req, res) => {
  try {
    const stats = getStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
