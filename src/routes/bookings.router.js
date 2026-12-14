import { Router } from "express";
import {
  getBookings,
  getAvailability,
  createBooking,
  getBookingById,
  addServiceToBooking,
  updateBookingStatus,
} from "../controllers/bookings.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createBookingSchema,
  addServiceToBookingParamsSchema,
  getBookingsQuerySchema,
  availabilityQuerySchema,
  updateBookingStatusSchema,
} from "../validators/bookings.validator.js";

const router = Router();

// Importante: /availability va antes que /:bid
router.get("/availability", validate(availabilityQuerySchema, "query"), getAvailability);
router.get("/", validate(getBookingsQuerySchema, "query"), getBookings);
router.post("/", validate(createBookingSchema), createBooking);
router.get("/:bid", getBookingById);
router.patch("/:bid/status", validate(updateBookingStatusSchema), updateBookingStatus);
router.post(
  "/:bid/services/:sid",
  validate(addServiceToBookingParamsSchema, "params"),
  addServiceToBooking
);

export default router;