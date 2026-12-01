const { Member } = require("../models");

const requiredFields = ["nom", "telephone"];

function memberFields(body, required = false) {
  const fields = {};
  const source = body && typeof body === "object" && !Array.isArray(body) ? body : {};

  if (required && requiredFields.some((field) => !(field in source))) {
    return { error: "nom and telephone are required" };
  }

  for (const field of requiredFields) {
    if (field in source) {
      if (typeof source[field] !== "string" || !source[field].trim()) {
        return { error: `${field} must be a non-empty string` };
      }
      fields[field] = source[field].trim();
    }
  }

  if ("photo" in source) {
    if (source.photo !== null && typeof source.photo !== "string") {
      return { error: "photo must be a string" };
    }
    fields.photo = typeof source.photo === "string" ? source.photo.trim() : null;
  }

  if ("status" in source) {
    if (!["nouveau", "actif", "inactif"].includes(source.status)) {
      return { error: "status must be nouveau, actif, or inactif" };
    }
    fields.status = source.status;
  }

  return { fields };
}

async function listMembers(req, res, next) {
  try {
    const members = await Member.findAll({
      where: { churchId: req.churchId },
      order: [["createdAt", "DESC"]],
    });
    return res.json({ members });
  } catch (error) {
    return next(error);
  }
}

async function getMember(req, res, next) {
  try {
    const member = await Member.findOne({
      where: { id: req.params.id, churchId: req.churchId },
    });
    if (!member) return res.status(404).json({ error: "Member not found" });
    return res.json({ member });
  } catch (error) {
    return next(error);
  }
}

async function createMember(req, res, next) {
  const { fields, error } = memberFields(req.body, true);
  if (error) return res.status(400).json({ error });

  try {
    const member = await Member.create({ ...fields, churchId: req.churchId });
    return res.status(201).json({ member });
  } catch (err) {
    return next(err);
  }
}

async function updateMember(req, res, next) {
  const { fields, error } = memberFields(req.body);
  if (error) return res.status(400).json({ error });
  if (Object.keys(fields).length === 0) {
    return res.status(400).json({ error: "At least one editable field is required" });
  }

  try {
    const member = await Member.findOne({
      where: { id: req.params.id, churchId: req.churchId },
    });
    if (!member) return res.status(404).json({ error: "Member not found" });
    await member.update(fields);
    return res.json({ member });
  } catch (err) {
    return next(err);
  }
}

async function deleteMember(req, res, next) {
  try {
    const deleted = await Member.destroy({
      where: { id: req.params.id, churchId: req.churchId },
    });
    if (!deleted) return res.status(404).json({ error: "Member not found" });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

module.exports = { listMembers, getMember, createMember, updateMember, deleteMember };
