const assert = require("node:assert/strict");
const http = require("node:http");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");

let server;
let fakeBotServer;
let sequelize;
let baseUrl;
let temporaryDirectory;

async function request(route, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const responseText = await response.text();
  let data;

  try {
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    data = responseText;
  }

  return { status: response.status, data };
}

before(async () => {
  temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "soultrack-api-"));
  process.env.DB_STORAGE = path.join(temporaryDirectory, "test.sqlite");
  process.env.JWT_SECRET = "integration-test-secret-not-for-production";
  process.env.FRONTEND_ORIGIN = "http://localhost:5173";

  const backend = require("../server");
  const models = require("../models");
  sequelize = models.sequelize;
  await sequelize.authenticate();
  await models.Church.sync();
  const legacyVisitorAttributes = Object.fromEntries(
    Object.entries(models.Visitor.rawAttributes)
      .filter(([name]) => name !== "whatsappOptIn")
      .map(([name, attribute]) => [
        name,
        {
          type: attribute.type,
          allowNull: attribute.allowNull,
          primaryKey: attribute.primaryKey,
          autoIncrement: attribute.autoIncrement,
          defaultValue: attribute.defaultValue,
          unique: attribute.unique,
        },
      ])
  );
  await sequelize.getQueryInterface().createTable(
    models.Visitor.getTableName(),
    legacyVisitorAttributes
  );
  server = await backend.startServer(0);
  const visitorColumns = await sequelize
    .getQueryInterface()
    .describeTable(models.Visitor.getTableName());
  assert.ok(visitorColumns.whatsappOptIn);
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (fakeBotServer) {
    await new Promise((resolve, reject) => {
      fakeBotServer.close((error) => error ? reject(error) : resolve());
    });
  }
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  if (sequelize) await sequelize.close();
  if (temporaryDirectory) {
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
  }
});

test("auth and church data APIs work and isolate tenant records", async () => {
  const suffix = randomUUID();
  const firstEmail = `church-${suffix}@example.test`;
  const secondEmail = `other-${suffix}@example.test`;
  const initialPassword = "Initial-Test-Password";
  const updatedPassword = "Updated-Test-Password";

  assert.equal((await request("/")).status, 200);
  assert.equal((await request("/api/visitors")).status, 401);

  const invalidRegistration = await request("/api/auth/register", {
    method: "POST",
    body: {},
  });
  assert.equal(invalidRegistration.status, 400);

  const invalidEmail = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: "Test Church",
      pastorName: "Test Pastor",
      email: "not-an-email",
      password: initialPassword,
    },
  });
  assert.equal(invalidEmail.status, 400);

  const registration = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: "Test Church",
      pastorName: "Test Pastor",
      email: firstEmail,
      password: initialPassword,
    },
  });
  assert.equal(registration.status, 201);
  assert.equal("passwordHash" in registration.data.church, false);

  const invalidLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: firstEmail, password: "wrong-password" },
  });
  assert.equal(invalidLogin.status, 401);

  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email: firstEmail, password: initialPassword },
  });
  assert.equal(login.status, 200);
  const token = login.data.token;

  const invalidVisitor = await request("/api/visitors", {
    method: "POST",
    token,
    body: { nom: "", prenom: "Test", telephone: "123" },
  });
  assert.equal(invalidVisitor.status, 400);

  const visitorResponse = await request("/api/visitors", {
    method: "POST",
    token,
    body: {
      nom: "Visiteur",
      prenom: "Test",
      telephone: "+237600000001",
      wantsToStay: true,
    },
  });
  assert.equal(visitorResponse.status, 201);
  assert.equal(visitorResponse.data.visitor.whatsappOptIn, false);
  assert.equal(visitorResponse.data.whatsapp.status, "skipped");
  const visitorId = visitorResponse.data.visitor.id;

  const visitorUpdate = await request(`/api/visitors/${visitorId}`, {
    method: "PATCH",
    token,
    body: { quartier: "Centre" },
  });
  assert.equal(visitorUpdate.status, 200);
  assert.equal(visitorUpdate.data.visitor.quartier, "Centre");

  const stats = await request("/api/dashboard/stats", { token });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.visitorsThisWeek, 1);
  assert.equal(stats.data.visitorsThisMonth, 1);
  assert.equal(stats.data.last7DaysGrowth.length, 7);
  assert.ok(stats.data.last7DaysGrowth.every(({ date }) => /^\d{4}-\d{2}-\d{2}$/.test(date)));

  const alerts = await request("/api/dashboard/alerts", { token });
  assert.equal(alerts.status, 200);
  assert.equal(alerts.data.pendingFollowUps.length, 1);
  assert.equal(alerts.data.pendingFollowUps[0].name, "Test Visiteur");

  const converted = await request(`/api/visitors/${visitorId}/convert`, {
    method: "POST",
    token,
    body: {},
  });
  assert.equal(converted.status, 200);
  assert.equal(converted.data.member.nom, "Test Visiteur");

  const duplicateConversion = await request(`/api/visitors/${visitorId}/convert`, {
    method: "POST",
    token,
    body: {},
  });
  assert.equal(duplicateConversion.status, 400);

  const profile = await request("/api/church/profile", { token });
  assert.equal(profile.status, 200);
  assert.equal("passwordHash" in profile.data.church, false);

  const profileUpdate = await request("/api/church/profile", {
    method: "PATCH",
    token,
    body: {
      name: "Updated Test Church",
      pastorName: "Updated Pastor",
      welcomeSmsMessage: "Welcome",
    },
  });
  assert.equal(profileUpdate.status, 200);
  assert.equal(profileUpdate.data.church.pastorName, "Updated Pastor");

  let botRequestBody;
  let botRequestSecret;
  fakeBotServer = http.createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    botRequestBody = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    botRequestSecret = request.headers["x-soultrack-bot-secret"];
    response.writeHead(202, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ status: "sent" }));
  });
  await new Promise((resolve) => fakeBotServer.listen(0, "127.0.0.1", resolve));
  process.env.WHATSAPP_BOT_URL = `http://127.0.0.1:${fakeBotServer.address().port}`;
  process.env.WHATSAPP_BOT_SHARED_SECRET = "integration-test-bot-shared-secret";

  const optedInVisitor = await request("/api/visitors", {
    method: "POST",
    token,
    body: {
      nom: "Consentement",
      prenom: "Amina",
      telephone: "+237600000002",
      whatsappOptIn: true,
    },
  });
  assert.equal(optedInVisitor.status, 201);
  assert.equal(optedInVisitor.data.whatsapp.status, "sent");
  assert.equal(botRequestSecret, process.env.WHATSAPP_BOT_SHARED_SECRET);
  assert.equal(botRequestBody.firstName, "Amina");
  assert.equal(botRequestBody.churchName, "Updated Test Church");
  assert.equal(botRequestBody.welcomeMessage, "Welcome");

  const memberList = await request("/api/members", { token });
  assert.equal(memberList.status, 200);
  assert.equal(memberList.data.members.length, 1);
  const memberId = memberList.data.members[0].id;

  const memberUpdate = await request(`/api/members/${memberId}`, {
    method: "PATCH",
    token,
    body: { status: "actif" },
  });
  assert.equal(memberUpdate.status, 200);
  assert.equal(memberUpdate.data.member.status, "actif");

  const invalidPasswordChange = await request("/api/auth/password", {
    method: "PATCH",
    token,
    body: { currentPassword: "wrong-password", newPassword: updatedPassword },
  });
  assert.equal(invalidPasswordChange.status, 401);

  const passwordChange = await request("/api/auth/password", {
    method: "PATCH",
    token,
    body: { currentPassword: initialPassword, newPassword: updatedPassword },
  });
  assert.equal(passwordChange.status, 200);

  const oldPasswordLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: firstEmail, password: initialPassword },
  });
  assert.equal(oldPasswordLogin.status, 401);

  const secondRegistration = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: "Other Church",
      pastorName: "Other Pastor",
      email: secondEmail,
      password: initialPassword,
    },
  });
  assert.equal(secondRegistration.status, 201);

  const secondLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: secondEmail, password: initialPassword },
  });
  const otherToken = secondLogin.data.token;
  const otherVisitors = await request("/api/visitors", { token: otherToken });
  const otherVisitor = await request(`/api/visitors/${visitorId}`, { token: otherToken });
  assert.equal(otherVisitors.status, 200);
  assert.equal(otherVisitors.data.visitors.length, 0);
  assert.equal(otherVisitor.status, 404);

  assert.equal((await request(`/api/members/${memberId}`, { method: "DELETE", token })).status, 204);
  assert.equal((await request(`/api/visitors/${visitorId}`, { method: "DELETE", token })).status, 204);
});
