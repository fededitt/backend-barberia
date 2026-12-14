import { Router } from "express";
import {
  renderHome,
  renderBooking,
  renderMyBookings,
  renderAdminServices,
  renderAdminBookings,
} from "../controllers/views.controller.js";

const router = Router();

// Sitio público
router.get("/", renderHome);
router.get("/reservar", renderBooking);
router.get("/mis-turnos", renderMyBookings);

// Panel de administración
router.get("/views/services", renderAdminServices);
router.get("/views/bookings", renderAdminBookings);

export default router;