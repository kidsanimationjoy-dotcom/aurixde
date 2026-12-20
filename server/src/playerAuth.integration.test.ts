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

    const reward = await service.creditReward(first.player.id, "integration-tournament-" + suffix, 100, "tournament-reward");
    const duplicateReward = await service.creditReward(first.player.id, "integration-tournament-" + suffix, 100, "tournament-reward");
    assert.equal(reward?.credited, true);
    assert.equal(duplicateReward?.credited, false);
    assert.equal(reward?.profile.hCoins, duplicateReward?.profile.hCoins);
  } finally {
    await service.close();
  }
});
