import { Router } from "express";
import { getEmails, getEmailById } from "../../db/repository.js";

const router = Router();

router.get("/", (req, res) => {
  const category = req.query.category as string | undefined;
  const priorityMin = req.query.priority_min
    ? parseInt(req.query.priority_min as string, 10)
    : undefined;
  const limit = req.query.limit
    ? parseInt(req.query.limit as string, 10)
    : undefined;

  const emails = getEmails({ category, priorityMin, limit });
  res.json(emails);
});

router.get("/:id", (req, res) => {
  const email = getEmailById(req.params.id);
  if (!email) {
    res.status(404).json({ error: "Email not found" });
    return;
  }
  res.json(email);
});

export default router;
