const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/auth");
const { getProfile, updateProfile } = require("../controllers/churchController");

router.use(requireAuth);
router.get("/profile", getProfile);
router.patch("/profile", updateProfile);

module.exports = router;
