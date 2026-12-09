const express = require("express");
const { createUser, getUsers, setUserActive } = require("../controllers/userController");

const router = express.Router();

router.get("/", getUsers);
router.post("/", createUser);
router.patch("/:id/active", setUserActive);

module.exports = router;
