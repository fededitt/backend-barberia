import BookingsDAO from "../dao/bookings.dao.js";

export default class BookingsRepository {
  constructor(dao = new BookingsDAO()) {
    this.dao = dao;
  }

  getAll() {
    return this.dao.getAll();
  }

  getByClientEmail(email) {
    return this.dao.getByClientEmail(email);
  }

  getActiveByBarberAndDate(barberId, date) {
    return this.dao.getActiveByBarberAndDate(barberId, date);
  }

  getByCode(code) {
    return this.dao.getByCode(code);
  }

  create(data) {
    return this.dao.create(data);
  }

  getById(id) {
    return this.dao.getById(id);
  }

  getByIdPopulated(id) {
    return this.dao.getByIdPopulated(id);
  }

  update(id, data) {
    return this.dao.update(id, data);
  }
}