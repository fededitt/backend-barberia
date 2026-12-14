import { Router } from "express";
import {
  renderHome,
  renderBooking,
  renderMyBookings,
} from "../controllers/views.controller.js";

const router = Router();

// Sitio público
router.get("/", renderHome);
router.get("/reservar", renderBooking);
router.get("/mis-turnos", renderMyBookings);

export default router;