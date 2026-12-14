import { Router } from "express";
import { renderHome } from "../controllers/views.controller.js";

const router = Router();

// Sitio público
router.get("/", renderHome);

export default router;