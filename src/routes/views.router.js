import { Router } from "express";
import { renderHome, renderBooking } from "../controllers/views.controller.js";

const router = Router();

// Sitio público
router.get("/", renderHome);
router.get("/reservar", renderBooking);

export default router;