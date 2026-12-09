const bcrypt = require("bcryptjs");

const BCRYPT_ROUNDS = 12;

const isStrongPassword = (password) =>
  typeof password === "string" &&
  Array.from(password).length >= 8 &&
  Buffer.byteLength(password, "utf8") <= 72 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password);

const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);
const verifyPassword = (password, passwordHash) =>
  bcrypt.compare(password, passwordHash);

module.exports = { hashPassword, isStrongPassword, verifyPassword };
