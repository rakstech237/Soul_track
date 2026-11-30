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

module.exports = { register, login };