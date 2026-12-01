const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/auth");
const {
  listVisitors,
  getVisitor,
  createVisitor,
  updateVisitor,
  deleteVisitor,
  convertVisitor,
} = require("../controllers/visitorsController");

router.use(requireAuth);
router.get("/", listVisitors);
router.post("/", createVisitor);
router.get("/:id", getVisitor);
router.patch("/:id", updateVisitor);
router.delete("/:id", deleteVisitor);
router.post("/:id/convert", convertVisitor);

module.exports = router;
