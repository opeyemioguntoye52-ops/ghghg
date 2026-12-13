const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_runner_01";
const BOB_UID = "bob_runner_02";

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

function validEntry(uid, overrides = {}) {
  const now = new Date(Date.now() - 2000);
  return {
    userId: uid,
    displayName: "Tunde Lagos",
    bestScore: 4250,
    bestDistanceMeters: 860,
    bestNaira: 1450,
    topSpeedKmh: 94,
    totalRuns: 5,
    routeTag: "3MB",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated user: cannot read, list, or write leaderboard", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(
    unauthDb
      .collection("leaderboard")
      .where("bestScore", ">=", 0)
      .orderBy("bestScore", "desc")
      .limit(50)
      .get()
  );
  await assertFails(
    unauthDb.collection("leaderboard").doc(ALICE_UID).set(validEntry(ALICE_UID))
  );
});

test("Authenticated owner: valid create and partial update succeed", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();

  await assertSucceeds(
    aliceDb.collection("leaderboard").doc(ALICE_UID).set(validEntry(ALICE_UID))
  );

  await assertSucceeds(
    aliceDb.collection("leaderboard").doc(ALICE_UID).update({
      displayName: "Tunde Odogwu",
      bestScore: 8900,
      bestDistanceMeters: 1620,
      bestNaira: 3200,
      topSpeedKmh: 112,
      totalRuns: 6,
      routeTag: "EKO",
      updatedAt: new Date(Date.now() - 500),
    })
  );
});

test("Authenticated user: rejects ghost fields, @DocumentId id key, future timestamps, and invalid bounds", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();

  // Ghost field rejected
  await assertFails(
    aliceDb
      .collection("leaderboard")
      .doc(ALICE_UID)
      .set(validEntry(ALICE_UID, { isAdmin: true }))
  );

  // @DocumentId `id` key rejected
  await assertFails(
    aliceDb
      .collection("leaderboard")
      .doc(ALICE_UID)
      .set(validEntry(ALICE_UID, { id: ALICE_UID }))
  );

  // Future timestamp rejected
  await assertFails(
    aliceDb
      .collection("leaderboard")
      .doc(ALICE_UID)
      .set(validEntry(ALICE_UID, { createdAt: new Date(Date.now() + 60000) }))
  );

  // Invalid negative score rejected
  await assertFails(
    aliceDb
      .collection("leaderboard")
      .doc(ALICE_UID)
      .set(validEntry(ALICE_UID, { bestScore: -10 }))
  );

  // Invalid routeTag rejected
  await assertFails(
    aliceDb
      .collection("leaderboard")
      .doc(ALICE_UID)
      .set(validEntry(ALICE_UID, { routeTag: "INVALID_ROUTE" }))
  );
});

test("Authenticated user: immutable createdAt & userId cannot be mutated on update", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  await assertSucceeds(
    aliceDb.collection("leaderboard").doc(ALICE_UID).set(validEntry(ALICE_UID))
  );

  await assertFails(
    aliceDb.collection("leaderboard").doc(ALICE_UID).update({
      createdAt: new Date(Date.now() - 100),
      updatedAt: new Date(Date.now() - 100),
    })
  );

  await assertFails(
    aliceDb.collection("leaderboard").doc(ALICE_UID).update({
      userId: BOB_UID,
      updatedAt: new Date(Date.now() - 100),
    })
  );
});

test("Cross-user isolation: Alice can read Bob's score but cannot create, overwrite, update, or delete Bob's doc", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection("leaderboard").doc(BOB_UID).set(validEntry(BOB_UID));
  });

  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();

  // Signed-in users can read another runner's public leaderboard entry
  await assertSucceeds(aliceDb.collection("leaderboard").doc(BOB_UID).get());

  // Cross-user writes and deletes must fail
  await assertFails(
    aliceDb.collection("leaderboard").doc(BOB_UID).set(validEntry(ALICE_UID))
  );
  await assertFails(
    aliceDb.collection("leaderboard").doc(BOB_UID).update({
      bestScore: 999999,
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(aliceDb.collection("leaderboard").doc(BOB_UID).delete());
});

test("Client query alignment: Kotlin sorted bestScore >= 0 query succeeds; unfiltered query fails", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("leaderboard").doc(ALICE_UID).set(validEntry(ALICE_UID, { bestScore: 3000 }));
    await db.collection("leaderboard").doc(BOB_UID).set(validEntry(BOB_UID, { bestScore: 7500 }));
  });

  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();

  // Exact match to LeaderboardRepository query
  await assertSucceeds(
    aliceDb
      .collection("leaderboard")
      .where("bestScore", ">=", 0)
      .orderBy("bestScore", "desc")
      .limit(50)
      .get()
  );

  // Unfiltered collection scan rejected because allow list requires resource.data.bestScore >= 0
  await assertFails(aliceDb.collection("leaderboard").get());
});
