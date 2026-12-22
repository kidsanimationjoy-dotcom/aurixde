import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PlayerAuthService } from "./playerAuth.js";

test("PostgreSQL accounts, friendships, exact-instance room invites and match settlement persist", {
  skip: process.env.HACKATHON_POSTGRES_TESTS !== "true" || !process.env.DATABASE_URL
}, async () => {
  const service = new PlayerAuthService(process.env.DATABASE_URL!);
  const suffix = randomUUID().replace(/-/g, "").slice(0, 10);
  try {
    const first = await service.register("first_" + suffix, "SecurePass#12345", "First Player");
    const second = await service.register("second_" + suffix, "SecurePass#12345", "Second Player");
    assert.ok(first.player.id);
    assert.ok(second.player.id);

    const login = await service.login("first_" + suffix, "SecurePass#12345");
    assert.equal(login.player.id, first.player.id);
    assert.equal((await service.authenticate(login.accessToken))?.id, first.player.id);

    const request = await service.sendFriendRequest(first.player.id, "second_" + suffix);
    assert.equal(request.ok, true);
    if (!request.ok) throw new Error("Friend request was not created");
    const accepted = await service.respondFriendRequest(second.player.id, request.request.id, "accept");
    assert.equal(accepted.ok, true);
    const friends = await service.listFriends(first.player.id);
    assert.equal(friends.some((friend: { id: string }) => friend.id === second.player.id), true);

    const invite = await service.sendRoomInvite(first.player.id, "second_" + suffix, "ROOM42", "africa-west", "https://africa-game.example", "africa-west-1-a");
    assert.equal(invite.ok, true);
    if (!invite.ok) throw new Error("Room invite was not created");
    const inbox = await service.listRoomInvites(second.player.id);
    assert.equal(inbox.some((item: { serverInstanceId: string }) => item.serverInstanceId === "africa-west-1-a"), true);
    const response = await service.respondRoomInvite(second.player.id, invite.invite.id, "accept");
    assert.equal(response.ok, true);
    if (!response.ok) throw new Error("Room invite was not accepted");
    assert.equal(response.serverInstanceId, "africa-west-1-a");
    assert.equal(response.serverUrl, "https://africa-game.example");

    const settled = await service.settleMatch(first.player.id, "integration-match-" + suffix, 1, true, 75);
    const duplicate = await service.settleMatch(first.player.id, "integration-match-" + suffix, 1, true, 75);
    assert.equal(settled.matchesPlayed, duplicate.matchesPlayed);
    assert.equal(settled.hCoins, duplicate.hCoins);

    assert.equal(first.player.nameCardsRemaining, 1);
    const freeNameChange = await service.changeDisplayName(first.player.id, "First Hero");
    assert.equal(freeNameChange.ok, true);
    if (!freeNameChange.ok) throw new Error("Free name-card change failed");
    assert.equal(freeNameChange.nameCardsRemaining, 0);
    assert.equal(freeNameChange.charged, 0);

    const noCard = await service.changeDisplayName(first.player.id, "First Legend");
    assert.equal(noCard.ok, false);
    if (noCard.ok) throw new Error("Name change should require a Name Card");
    assert.equal(noCard.error, "NO_NAME_CARD");

    await service.creditReward(first.player.id, "integration-name-funds-" + suffix, 6000, "tournament-reward");
    const purchasedCard = await service.purchaseNameCard(first.player.id);
    assert.equal(purchasedCard.ok, true);
    if (!purchasedCard.ok) throw new Error("Name Card purchase failed");
    assert.equal(purchasedCard.charged, 500);
    assert.equal(purchasedCard.nameCardsRemaining, 1);
    assert.equal(purchasedCard.hCoins, 5575);

    const paidNameChange = await service.changeDisplayName(first.player.id, "First Legend");
    assert.equal(paidNameChange.ok, true);
    if (!paidNameChange.ok) throw new Error("Name change using purchased card failed");
    assert.equal(paidNameChange.charged, 0);
    assert.equal(paidNameChange.hCoins, 5575);
    assert.equal(paidNameChange.displayName, "First Legend");
    assert.equal(paidNameChange.nameCardsRemaining, 0);

    const cannotAffordAnotherCard = await service.purchaseNameCard(first.player.id, 6000);
    assert.equal(cannotAffordAnotherCard.ok, false);
    if (cannotAffordAnotherCard.ok) throw new Error("Name Card purchase should require more Hackacoins");
    assert.equal(cannotAffordAnotherCard.error, "INSUFFICIENT_HACACOINS");

    const generalRequestId = randomUUID();
    const generalCard = await service.purchaseStoreCard(first.player.id, "tournament-entry-card", 500, generalRequestId);
    assert.equal(generalCard.ok, true);
    if (!generalCard.ok) throw new Error("Tournament Entry Card purchase failed");
    assert.equal(generalCard.quantity, 1);
    assert.equal(generalCard.charged, 500);
    const retriedPurchase = await service.purchaseStoreCard(first.player.id, "tournament-entry-card", 500, generalRequestId);
    assert.equal(retriedPurchase.ok, true);
    if (!retriedPurchase.ok) throw new Error("Idempotent purchase retry failed");
    assert.equal(retriedPurchase.alreadyProcessed, true);
    assert.equal(retriedPurchase.quantity, 1);

    const openCard = await service.purchaseStoreCard(first.player.id, "open-cup-entry-card", 300, randomUUID());
    assert.equal(openCard.ok, true);
    const duoCard = await service.purchaseStoreCard(first.player.id, "duo-cup-entry-card", 400, randomUUID());
    assert.equal(duoCard.ok, true);
    const inventoryBefore = await service.listStoreInventory(first.player.id);
    assert.equal(inventoryBefore.find(item => item.cardId === "tournament-entry-card")?.quantity, 1);
    assert.equal(inventoryBefore.find(item => item.cardId === "open-cup-entry-card")?.quantity, 1);
    assert.equal(inventoryBefore.find(item => item.cardId === "duo-cup-entry-card")?.quantity, 1);

    const tournamentId = randomUUID();
    const redemption = await service.redeemTournamentCard(first.player.id, tournamentId, "tournament-entry-card");
    assert.equal(redemption.ok, true);
    if (!redemption.ok) throw new Error("Tournament card redemption failed");
    assert.equal(redemption.alreadyRedeemed, false);
    const redemptionRetry = await service.redeemTournamentCard(first.player.id, tournamentId, "tournament-entry-card");
    assert.equal(redemptionRetry.ok, true);
    if (!redemptionRetry.ok) throw new Error("Redemption retry failed");
    assert.equal(redemptionRetry.alreadyRedeemed, true);
    const inventoryAfter = await service.listStoreInventory(first.player.id);
    assert.equal(inventoryAfter.find(item => item.cardId === "tournament-entry-card"), undefined);
    const wrongCardRetry = await service.redeemTournamentCard(first.player.id, tournamentId, "open-cup-entry-card");
    assert.equal(wrongCardRetry.ok, false);
    if (wrongCardRetry.ok) throw new Error("A second card must not be consumed for the same tournament");

    const reward = await service.creditReward(first.player.id, "integration-tournament-" + suffix, 100, "tournament-reward");
    const duplicateReward = await service.creditReward(first.player.id, "integration-tournament-" + suffix, 100, "tournament-reward");
    assert.equal(reward?.credited, true);
    assert.equal(duplicateReward?.credited, false);
    assert.equal(reward?.profile.hCoins, duplicateReward?.profile.hCoins);

    const roomStartedAt = Date.now();
    const savedMemory = await service.addAurixRoomMemory(first.player.id, "R7XK2M", roomStartedAt, "decision", "Keep the arena lighting calm and readable.");
    assert.equal(savedMemory.ok, true);
    if (!savedMemory.ok) throw new Error("AURIX room memory was not saved");
    const ownMemory = await service.listAurixRoomMemory(first.player.id, "R7XK2M", roomStartedAt);
    assert.equal(ownMemory.length, 1);
    assert.equal(ownMemory[0].content, "Keep the arena lighting calm and readable.");
    assert.equal((await service.listAurixRoomMemory(second.player.id, "R7XK2M", roomStartedAt)).length, 0);
    assert.equal((await service.listAurixRoomMemory(first.player.id, "R7XK2M", roomStartedAt + 1)).length, 0);
    assert.equal(await service.deleteAurixRoomMemory(second.player.id, "R7XK2M", roomStartedAt, savedMemory.entry.id), false);
    assert.equal(await service.deleteAurixRoomMemory(first.player.id, "R7XK2M", roomStartedAt, savedMemory.entry.id), true);
    assert.equal((await service.listAurixRoomMemory(first.player.id, "R7XK2M", roomStartedAt)).length, 0);

    const firstDraft = await service.saveAurixDraftVersion(
      first.player.id, "R7XK2M", roomStartedAt, "Builder", "peaceful_environment",
      { kind: "peaceful_environment", title: "Garden Plaza", description: "A calm social space.", tags: ["garden"], requiresApproval: true },
      { objective: "Create a garden plaza", steps: ["Plan", "Build", "Review"], acceptanceCriteria: ["Readable paths"], riskChecks: ["Room-only"] },
      ["test-provider"], false
    );
    assert.equal(firstDraft.ok, true);
    if (!firstDraft.ok) throw new Error("Initial AURIX draft version was not saved");
    assert.equal(firstDraft.version.version, 1);
    const secondDraft = await service.saveAurixDraftVersion(
      first.player.id, "R7XK2M", roomStartedAt, "Builder", "peaceful_environment",
      { kind: "peaceful_environment", title: "Garden Plaza Rev 2", description: "A calm social space with wider paths.", tags: ["garden", "wide-paths"], requiresApproval: true },
      { objective: "Improve the garden plaza", steps: ["Review", "Revise", "Check"], acceptanceCriteria: ["Wider paths"], riskChecks: ["Room-only"] },
      ["test-provider"], true, firstDraft.version.id
    );
    assert.equal(secondDraft.ok, true);
    if (!secondDraft.ok) throw new Error("AURIX draft revision was not saved");
    assert.equal(secondDraft.version.version, 2);
    assert.equal(secondDraft.version.draftKey, firstDraft.version.draftKey);
    const loadedDraft = await service.getAurixDraftVersion(first.player.id, secondDraft.version.id);
    assert.equal(loadedDraft?.draft.title, "Garden Plaza Rev 2");
    assert.equal(loadedDraft?.plan.objective, "Improve the garden plaza");
    assert.equal(loadedDraft?.providers[0], "test-provider");
    assert.equal(await service.getAurixDraftVersion(second.player.id, secondDraft.version.id), null);
    const history = await service.listAurixDraftVersions(first.player.id, "R7XK2M", roomStartedAt);
    assert.equal(history.length, 2);
    assert.equal(history.find(item => item.id === firstDraft.version.id)?.status, "superseded");
    assert.equal(history.find(item => item.id === secondDraft.version.id)?.status, "pending");
    assert.equal((await service.listAurixDraftVersions(second.player.id, "R7XK2M", roomStartedAt)).length, 0);
    assert.equal(await service.setAurixDraftVersionStatus(second.player.id, "R7XK2M", roomStartedAt, secondDraft.version.id, "approved"), false);
    assert.equal(await service.setAurixDraftVersionStatus(first.player.id, "R7XK2M", roomStartedAt, secondDraft.version.id, "approved"), true);
    const approvedHistory = await service.listAurixDraftVersions(first.player.id, "R7XK2M", roomStartedAt);
    assert.equal(approvedHistory.find(item => item.id === secondDraft.version.id)?.status, "approved");

    const workspaceDraft = await service.saveAurixDraftVersion(
      first.player.id, "R7XK2M", roomStartedAt, "Builder", "workspace_change",
      {
        kind: "workspace_change",
        title: "Add a status panel",
        description: "A safe isolated UI helper.",
        tags: ["ui"],
        requiresApproval: true,
        workspaceChange: {
          title: "Add a status panel",
          summary: "Adds a small status preview.",
          files: [{
            path: "game/scripts/aurix_generated/status_panel.gd",
            content: "extends RefCounted\\nfunc feature_title() -> String:\\n\\treturn \\"Status Panel\\"\\nfunc feature_description() -> String:\\n\\treturn \\"A safe UI preview.\\"\\nfunc build_preview() -> Control:\\n\\treturn Control.new()\\n"
          }]
        }
      },
      { objective: "Add a status panel", steps: ["Plan", "Generate", "Review"], acceptanceCriteria: ["UI preview"], riskChecks: ["Isolated workspace"] },
      ["test-provider"], false
    );
    assert.equal(workspaceDraft.ok, true);
    if (!workspaceDraft.ok) throw new Error("AURIX workspace draft was not saved");
    assert.equal(await service.setAurixDraftPullRequest(
      first.player.id, "R7XK2M", roomStartedAt, workspaceDraft.version.id, 42, workspaceDraft.version.id
    ), true);
    assert.equal(await service.setAurixDraftPullRequest(
      second.player.id, "R7XK2M", roomStartedAt, workspaceDraft.version.id, 42, workspaceDraft.version.id
    ), false);
    const linkedWorkspaceDraft = await service.getAurixDraftVersion(first.player.id, workspaceDraft.version.id);
    assert.equal(linkedWorkspaceDraft?.githubPullRequestNumber, 42);
    assert.equal(linkedWorkspaceDraft?.githubPullRequestDraftId, workspaceDraft.version.id);

    const nextRoomStartedAt = roomStartedAt + 10;
    const restoredDraft = await service.saveAurixDraftVersion(
      first.player.id, "R7XK2N", nextRoomStartedAt, "Builder", "peaceful_environment",
      { kind: "peaceful_environment", title: "Garden Plaza Restored", description: "Continue from saved history in a new room.", tags: ["restored"], requiresApproval: true },
      { objective: "Continue saved work", steps: ["Load", "Revise", "Review"], acceptanceCriteria: ["New room"], riskChecks: ["Owner only"] },
      ["test-provider"], false, secondDraft.version.id
    );
    assert.equal(restoredDraft.ok, true);
    if (!restoredDraft.ok) throw new Error("AURIX could not branch a saved draft into a new room");
    assert.equal(restoredDraft.version.version, 3);
    assert.equal(restoredDraft.version.draftKey, firstDraft.version.draftKey);
    const recentHistory = await service.listRecentAurixDraftVersions(first.player.id);
    assert.equal(recentHistory.length, 4);
    assert.equal(recentHistory.some(item => item.id === firstDraft.version.id), true);
    assert.equal((await service.listRecentAurixDraftVersions(second.player.id)).length, 0);
  } finally {
    await service.close();
  }
});
