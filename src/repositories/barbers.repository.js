import BarbersDAO from "../dao/barbers.dao.js";

export default class BarbersRepository {
  constructor(dao = new BarbersDAO()) {
    this.dao = dao;
  }

  getAll() {
    return this.dao.getAll();
  }

  getById(id) {
    return this.dao.getById(id);
  }
}