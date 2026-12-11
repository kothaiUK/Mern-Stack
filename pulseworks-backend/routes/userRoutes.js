const express = require("express");
const {
  createUser,
  getUsers,
  resetUserPassword,
  setUserActive,
} = require("../controllers/userController");

const router = express.Router();

router.get("/", getUsers);
router.post("/", createUser);
router.patch("/:id/active", setUserActive);
router.patch("/:id/password", resetUserPassword);

module.exports = router;
