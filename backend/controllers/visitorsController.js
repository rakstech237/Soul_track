const { Visitor, Member, Church, sequelize } = require("../models");

const requiredFields = ["nom", "prenom", "telephone"];
const optionalStringFields = ["sexe", "quartier", "sujetPriere"];

function visitorFields(body, required = false) {
  const fields = {};
  const source = body && typeof body === "object" && !Array.isArray(body) ? body : {};

  if (required && requiredFields.some((field) => !(field in source))) {
    return { error: "nom, prenom, and telephone are required" };
  }

  for (const field of requiredFields) {
    if (field in source) {
      if (typeof source[field] !== "string" || !source[field].trim()) {
        return { error: `${field} must be a non-empty string` };
      }
      fields[field] = source[field].trim();
    }
  }

  for (const field of optionalStringFields) {
    if (field in source) {
      if (source[field] !== null && typeof source[field] !== "string") {
        return { error: `${field} must be a string` };
      }
      if (
        field === "sexe" &&
        source[field] !== null &&
        !["H", "F"].includes(source[field])
      ) {
        return { error: "sexe must be H or F" };
      }
      fields[field] =
        typeof source[field] === "string" ? source[field].trim() : source[field];
    }
  }

  if ("wantsToStay" in source) {
    if (typeof source.wantsToStay !== "boolean") {
      return { error: "wantsToStay must be a boolean" };
    }
    fields.wantsToStay = source.wantsToStay;
  }

  if ("whatsappOptIn" in source) {
    if (typeof source.whatsappOptIn !== "boolean") {
      return { error: "whatsappOptIn must be a boolean" };
    }
    fields.whatsappOptIn = source.whatsappOptIn;
  }

  return { fields };
}

async function sendWhatsAppWelcome(visitor, church) {
  const botUrl = process.env.WHATSAPP_BOT_URL;
  const sharedSecret = process.env.WHATSAPP_BOT_SHARED_SECRET;
  if (!botUrl || !sharedSecret) {
    return { status: "not_configured", message: "Le bot WhatsApp n’est pas configuré." };
  }

  try {
    const response = await fetch(new URL("/messages/welcome", botUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-SoulTrack-Bot-Secret": sharedSecret,
      },
      body: JSON.stringify({
        visitorId: visitor.id,
        phone: visitor.telephone,
        firstName: visitor.prenom,
        churchName: church.name,
        welcomeMessage: church.welcomeSmsMessage,
      }),
      signal: AbortSignal.timeout(5000),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        status: "failed",
        message: data.error || `Le bot WhatsApp a répondu avec le statut ${response.status}.`,
      };
    }
    return data;
  } catch (error) {
    console.error("WhatsApp welcome request failed:", error.message);
    return { status: "unavailable", message: "Le bot WhatsApp est indisponible." };
  }
}

async function listVisitors(req, res, next) {
  try {
    const visitors = await Visitor.findAll({
      where: { churchId: req.churchId },
      order: [["createdAt", "DESC"]],
    });
    return res.json({ visitors });
  } catch (error) {
    return next(error);
  }
}

async function getVisitor(req, res, next) {
  try {
    const visitor = await Visitor.findOne({
      where: { id: req.params.id, churchId: req.churchId },
    });
    if (!visitor) return res.status(404).json({ error: "Visitor not found" });
    return res.json({ visitor });
  } catch (error) {
    return next(error);
  }
}

async function createVisitor(req, res, next) {
  const { fields, error } = visitorFields(req.body, true);
  if (error) return res.status(400).json({ error });

  try {
    const visitor = await Visitor.create({ ...fields, churchId: req.churchId });
    if (!visitor.whatsappOptIn) {
      return res.status(201).json({
        visitor,
        whatsapp: { status: "skipped", message: "Aucun consentement WhatsApp n’a été enregistré." },
      });
    }

    let whatsapp;
    try {
      const church = await Church.findByPk(req.churchId, {
        attributes: ["name", "welcomeSmsMessage"],
      });
      whatsapp = church
        ? await sendWhatsAppWelcome(visitor, church)
        : { status: "failed", message: "L’église associée au visiteur est introuvable." };
    } catch (error) {
      console.error("Unable to prepare WhatsApp welcome:", error.message);
      whatsapp = { status: "failed", message: "Le message WhatsApp n’a pas pu être préparé." };
    }

    return res.status(201).json({ visitor, whatsapp });
  } catch (err) {
    return next(err);
  }
}

async function updateVisitor(req, res, next) {
  const { fields, error } = visitorFields(req.body);
  if (error) return res.status(400).json({ error });
  if (Object.keys(fields).length === 0) {
    return res.status(400).json({ error: "At least one editable field is required" });
  }

  try {
    const visitor = await Visitor.findOne({
      where: { id: req.params.id, churchId: req.churchId },
    });
    if (!visitor) return res.status(404).json({ error: "Visitor not found" });
    await visitor.update(fields);
    return res.json({ visitor });
  } catch (err) {
    return next(err);
  }
}

async function deleteVisitor(req, res, next) {
  try {
    const deleted = await Visitor.destroy({
      where: { id: req.params.id, churchId: req.churchId },
    });
    if (!deleted) return res.status(404).json({ error: "Visitor not found" });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

async function convertVisitor(req, res, next) {
  try {
    const result = await sequelize.transaction(async (transaction) => {
      const visitor = await Visitor.findOne({
        where: { id: req.params.id, churchId: req.churchId },
        transaction,
      });

      if (!visitor) return { notFound: true };
      if (visitor.converted) return { alreadyConverted: true };

      const member = await Member.create(
        {
          nom: [visitor.prenom, visitor.nom].filter(Boolean).join(" "),
          telephone: visitor.telephone,
          churchId: req.churchId,
        },
        { transaction }
      );
      await visitor.update({ converted: true }, { transaction });
      return { visitor, member };
    });

    if (result.notFound) return res.status(404).json({ error: "Visitor not found" });
    if (result.alreadyConverted) {
      return res.status(400).json({ error: "Visitor has already been converted" });
    }
    return res.json({ visitor: result.visitor, member: result.member });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listVisitors,
  getVisitor,
  createVisitor,
  updateVisitor,
  deleteVisitor,
  convertVisitor,
};
