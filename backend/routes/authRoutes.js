const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/auth");
const { register, login, changePassword } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.patch("/password", requireAuth, changePassword);

module.exports = router;