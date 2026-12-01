const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/auth");
const {
  listMembers,
  getMember,
  createMember,
  updateMember,
  deleteMember,
} = require("../controllers/membersController");

router.use(requireAuth);
router.get("/", listMembers);
router.post("/", createMember);
router.get("/:id", getMember);
router.patch("/:id", updateMember);
router.delete("/:id", deleteMember);

module.exports = router;
