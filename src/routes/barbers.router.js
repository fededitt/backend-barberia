import { Router } from "express";
import { getBarbers } from "../controllers/barbers.controller.js";

const router = Router();

router.get("/", getBarbers);

export default router;