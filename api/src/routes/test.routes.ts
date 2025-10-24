import { Router } from "express";
import { getTests } from "../controllers/test.controller";

const router = Router();

router.get("/", getTests);

export default router;