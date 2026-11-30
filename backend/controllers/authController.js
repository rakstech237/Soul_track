const bcrypt = require("bcrypt");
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

  try {
    const church = await Church.create({
      name: name.trim(),
      pastorName: pastorName.trim(),
      email: email.trim().toLowerCase(),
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

module.exports = { register };