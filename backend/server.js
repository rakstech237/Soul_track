require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { DataTypes } = require("sequelize");
const { sequelize, Visitor } = require("./models");
const dashboardRoutes = require("./routes/dashboardRoutes");
const errorHandler = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const visitorsRoutes = require("./routes/visitorsRoutes");
const membersRoutes = require("./routes/membersRoutes");
const churchRoutes = require("./routes/churchRoutes");

const app = express();

app.use(express.json({ limit: "10kb" }));
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173" }));

// Feature routes
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/visitors", visitorsRoutes);
app.use("/api/members", membersRoutes);
app.use("/api/church", churchRoutes);
// Simple health check route to confirm the server is alive
app.get("/", (req, res) => {
  res.json({ message: "SoulTrack backend is running" });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Centralized error handler — must be the LAST app.use()
app.use(errorHandler);

async function startServer(requestedPort = process.env.PORT || 5000) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters");
  }

  const port = Number(requestedPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("PORT must be an integer between 0 and 65535");
  }

  await sequelize.authenticate();
  await sequelize.sync();
  await ensureVisitorWhatsappConsentColumn();

  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(port, () => resolve(listeningServer));
    listeningServer.once("error", reject);
  });

  const address = server.address();
  const actualPort = address && typeof address === "object" ? address.port : port;
  console.log(`Server running on http://localhost:${actualPort}`);
  return server;
}

async function ensureVisitorWhatsappConsentColumn() {
  const queryInterface = sequelize.getQueryInterface();
  const tableName = Visitor.getTableName();
  const columns = await queryInterface.describeTable(tableName);
  if (!columns.whatsappOptIn) {
    await queryInterface.addColumn(tableName, "whatsappOptIn", {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  }
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Backend startup failed:", error);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };