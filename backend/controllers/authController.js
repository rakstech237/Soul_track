const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Church } = require("../models");

async function register(req, res, next) {
  const { name, pastorName, email, password } = req.body || {};

  if ([name, pastorName, email, password].some(
    (value) => typeof value !== "string" || !value.trim()
  )) {
    return res.status(400).json({ error: "All fields are required" });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Password must be no more than 72 bytes" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: "A valid email address is required" });
  }

  try {
    const church = await Church.create({
      name: name.trim(),
      pastorName: pastorName.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
    });

    return res.status(201).json({
      church: {
        id: church.id,
        name: church.name,
        pastorName: church.pastorName,
        email: church.email,
      },
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ error: "This email is already registered" });
    }

    return next(error);
  }
}

async function login(req, res, next) {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const church = await Church.findOne({
      where: { email: email.trim().toLowerCase() },
    });

    if (!church || !(await bcrypt.compare(password, church.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { churchId: church.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      token,
      church: {
        id: church.id,
        name: church.name,
        pastorName: church.pastorName,
        email: church.email,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function changePassword(req, res, next) {
  const { currentPassword, newPassword } = req.body || {};

  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    typeof newPassword !== "string" ||
    !newPassword
  ) {
    return res.status(400).json({ error: "Current and new passwords are required" });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ error: "New password must be at least 8 characters" });
  }

  if (Buffer.byteLength(newPassword, "utf8") > 72) {
    return res.status(400).json({ error: "New password must be no more than 72 bytes" });
  }

  try {
    const church = await Church.findByPk(req.churchId);
    if (!church) return res.status(404).json({ error: "Church not found" });

    if (!(await bcrypt.compare(currentPassword, church.passwordHash))) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }

    if (await bcrypt.compare(newPassword, church.passwordHash)) {
      return res.status(400).json({ error: "New password must be different" });
    }

    await church.update({ passwordHash: await bcrypt.hash(newPassword, 12) });
    return res.json({ message: "Password updated" });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, changePassword };