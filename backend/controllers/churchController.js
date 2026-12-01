const { Church } = require("../models");

const profileFields = ["name", "pastorName", "welcomeSmsMessage"];

function churchFields(body) {
  const fields = {};
  const source = body && typeof body === "object" && !Array.isArray(body) ? body : {};

  for (const field of ["name", "pastorName"]) {
    if (field in source) {
      if (typeof source[field] !== "string" || !source[field].trim()) {
        return { error: `${field} must be a non-empty string` };
      }
      fields[field] = source[field].trim();
    }
  }

  if ("welcomeSmsMessage" in source) {
    if (
      source.welcomeSmsMessage !== null &&
      typeof source.welcomeSmsMessage !== "string"
    ) {
      return { error: "welcomeSmsMessage must be a string" };
    }
    fields.welcomeSmsMessage =
      typeof source.welcomeSmsMessage === "string"
        ? source.welcomeSmsMessage.trim()
        : null;
  }

  return { fields };
}

function profileResponse(church) {
  return {
    id: church.id,
    name: church.name,
    pastorName: church.pastorName,
    email: church.email,
    welcomeSmsMessage: church.welcomeSmsMessage,
  };
}

async function getProfile(req, res, next) {
  try {
    const church = await Church.findByPk(req.churchId, {
      attributes: ["id", "name", "pastorName", "email", "welcomeSmsMessage"],
    });
    if (!church) return res.status(404).json({ error: "Church not found" });
    return res.json({ church: profileResponse(church) });
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  const { fields, error } = churchFields(req.body);
  if (error) return res.status(400).json({ error });
  if (!profileFields.some((field) => field in fields)) {
    return res.status(400).json({ error: "At least one editable field is required" });
  }

  try {
    const church = await Church.findByPk(req.churchId);
    if (!church) return res.status(404).json({ error: "Church not found" });
    await church.update(fields);
    return res.json({ church: profileResponse(church) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getProfile, updateProfile };
