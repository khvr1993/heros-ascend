import assert from 'node:assert/strict';
import test from 'node:test';
import { BOARD_TILES } from './catalog';
import {
  activateHeroSignature,
  applyHealthCollapse,
  calculateRollXpGain,
  chooseAiStance,
  createInitialMatch,
  getTileCoordinates,
  initiateAttack,
  previewAttackOutcome,
  resolveDiceMove,
  selectBestDefenseIndex,
} from './engine';

test('Boustrophedon board coordinates map tiles 1, 10, 11, 20, and 100 accurately', () => {
  assert.deepEqual(getTileCoordinates(1), { row: 9, col: 0 });
  assert.deepEqual(getTileCoordinates(10), { row: 9, col: 9 });
  assert.deepEqual(getTileCoordinates(11), { row: 8, col: 9 });
  assert.deepEqual(getTileCoordinates(20), { row: 8, col: 0 });
  assert.deepEqual(getTileCoordinates(100), { row: 0, col: 0 });
});

test('Board has fewer rare Defense tiles (4) and prominent Attack tiles (>=12)', () => {
  const defCount = BOARD_TILES.filter((t) => t.special?.category === 'defense').length;
  const atkCount = BOARD_TILES.filter((t) => t.special?.category === 'attack').length;
  assert.equal(defCount, 4);
  assert.ok(atkCount >= 12, `Expected >=12 attack tiles, got ${atkCount}`);
});

test('Rolling higher dice charges more Power XP and automatically passes turn (attacks happen before rolling)', () => {
  const lowXp = calculateRollXpGain(1, 1, 1, () => 0);
  const highXp = calculateRollXpGain(6, 1, 1, () => 0);
  const underdogXp = calculateRollXpGain(3, 10, 40, () => 0);
  const evenXp = calculateRollXpGain(3, 40, 40, () => 0);

  assert.ok(highXp > lowXp, 'Roll 6 should charge more XP than Roll 1');
  assert.ok(underdogXp > evenXp, 'Trailing player should get Underdog XP bonus');

  const match = createInitialMatch('thor', 'goku', '2p');
  const afterRoll = resolveDiceMove(match, 'standard', 4, 4, 0, 18);
  assert.equal(afterRoll.players[0].xp, 18);
  assert.equal(afterRoll.activeSlot, 1, 'Turn should pass to Player 2 right after rolling');
  assert.equal(afterRoll.phase, 'pre_roll');
});

test('Hero XP attacks stay locked below threshold, unlock at threshold, spend XP, and only fire pre-roll', () => {
  const match = createInitialMatch('thor', 'goku', '2p');
  match.players[0].xp = 20;
  match.players[1].position = 20;

  // Below 25 XP: Mjolnir Toss cannot fire
  const blockedAttempt = initiateAttack(match, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.equal(blockedAttempt.players[1].hp, 100);
  assert.equal(blockedAttempt.hasAttackedThisTurn, false);

  // At 30 XP: Mjolnir Toss unlocks, spends 25 XP, deals 15 + 5 (Thor passive) = 20 HP & -3 tiles
  match.players[0].xp = 30;
  const fired = initiateAttack(match, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.equal(fired.players[0].xp, 5);
  assert.equal(fired.players[1].hp, 80);
  assert.equal(fired.players[1].position, 17);
  assert.equal(fired.hasAttackedThisTurn, true);
  assert.equal(fired.phase, 'pre_roll', 'Player still rolls their dice after attacking pre-roll');
});

test('Best Defense automatically triggers when attacked (no manual prompt required)', () => {
  const match = createInitialMatch('goku', 'captain', '2p');
  match.players[0].xp = 75;
  match.players[1].position = 30;
  match.players[1].defenses = ['bat_grapple', 'mirror_dimension', 'vibranium_shield'];

  // Best defense against heavy 35 HP + 6 knockback Kamehameha should pick Mirror Dimension
  const bestIdx = selectBestDefenseIndex(match.players[1], 35, 6, 0);
  assert.equal(bestIdx, 1);

  const afterAttack = initiateAttack(match, { source: 'hero', attackId: 'goku_kamehameha_wave' });
  assert.equal(afterAttack.phase, 'pre_roll');
  assert.equal(afterAttack.lastAttackOutcome?.outcome, 'reflected');
  assert.equal(afterAttack.lastAttackOutcome?.defenseUsedId, 'mirror_dimension');
  assert.equal(afterAttack.players[1].hp, 100, 'Defender took zero damage');
  assert.equal(afterAttack.players[0].hp, 82, 'Attacker took 50% reflected damage (rounded)');
  assert.equal(afterAttack.players[1].defenses.length, 2, 'Auto-used Mirror Dimension consumed');
});

test('Health Collapse drops progress by 50% (Tile 50 -> Tile 25) and grants Second Wind HP + XP', () => {
  const match = createInitialMatch('thor', 'goku', '2p');
  const goku = { ...match.players[1], position: 50, hp: -5, xp: 10 };
  const result = applyHealthCollapse(goku);
  assert.equal(result.collapsed, true);
  assert.equal(result.droppedPos, 25);
  assert.equal(result.player.position, 25);
  assert.equal(result.player.hp, 75, 'Goku Zenkai Surge revives at 75 HP');
  assert.equal(result.player.xp, 45, 'Goku Zenkai Surge adds +35 Power XP');
});

test('Mind-game preview warns when knockback drops opponent onto a power-up tile', () => {
  const match = createInitialMatch('spider', 'thor', '2p');
  match.players[0].xp = 30;
  match.players[1].position = 25; // Tile 25 - 4 (Web Yank) = Tile 21 (Bifrost Warp +10!)

  const preview = previewAttackOutcome(match, 0, {
    source: 'hero',
    attackId: 'spider_web_yank',
  });
  assert.ok(preview !== null);
  assert.equal(preview.projectedTargetPos, 21);
  assert.ok(preview.landingWarning?.includes('Bifrost Warp'));
});

test('Skip-Turn attack (Solar Flare / Thunder Shock) forces opponent to skip next dice roll', () => {
  const match = createInitialMatch('goku', 'thor', '2p');
  match.players[0].xp = 50;
  match.players[1].position = 20;

  const stunned = initiateAttack(match, { source: 'hero', attackId: 'goku_solar_flare' });
  assert.equal(stunned.players[1].frozenTurns, 1);
  assert.equal(stunned.lastAttackOutcome?.outcome, 'frozen');

  // Goku now rolls his dice to finish turn 1
  const afterGokuRoll = resolveDiceMove(stunned, 'standard', 2, 2, 0, 12);
  assert.equal(afterGokuRoll.activeSlot, 1);

  // Thor's turn: frozen -> skips movement & thaws back to Goku
  const afterThorSkip = resolveDiceMove(afterGokuRoll, 'standard', 0, 0, 0, 0);
  assert.equal(afterThorSkip.players[1].position, 20);
  assert.equal(afterThorSkip.players[1].frozenTurns, 0);
  assert.equal(afterThorSkip.activeSlot, 0);
});

test('Reaching Tile 100 via dice roll or Hero Signature triggers victory state', () => {
  const match = createInitialMatch('goku', 'thor', '2p');
  match.players[0].position = 95;
  const winBySig = activateHeroSignature(match);
  assert.equal(winBySig.phase, 'victory');
  assert.equal(winBySig.winnerSlot, 0);
});

test('Extra dice modes (Power Dash +2 & Precision Step 1-3) default to OFF and restrict AI to standard rolls', () => {
  const classic = createInitialMatch('thor', 'goku', 'ai');
  assert.equal(classic.diceModesEnabled, false);
  classic.activeSlot = 1;
  classic.players[1].position = 95;
  assert.equal(chooseAiStance(classic), 'standard');

  const advanced = createInitialMatch('thor', 'goku', 'ai', true);
  assert.equal(advanced.diceModesEnabled, true);
  advanced.activeSlot = 1;
  advanced.players[1].position = 95;
  assert.equal(chooseAiStance(advanced), 'power_dash');
});

test('Using an attack enforces a 2-turn cooldown before the player can attack again', () => {
  let match = createInitialMatch('thor', 'goku', '2p');
  match.players[0].xp = 100;
  match.players[1].position = 20;

  // Turn 1: Thor attacks -> cooldown becomes 2
  match = initiateAttack(match, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.equal(match.players[0].attackCooldownTurns, 2);

  // Thor rolls to end Turn 1 (cooldown stays 2 because he attacked on Turn 1)
  match = resolveDiceMove(match, 'standard', 1, 1, 0, 10);
  assert.equal(match.players[0].attackCooldownTurns, 2);
  // Goku rolls Turn 1
  match = resolveDiceMove(match, 'standard', 1, 1, 0, 10);

  // Turn 2: Thor's cooldown is 2 -> attack attempt is blocked!
  assert.equal(match.activeSlot, 0);
  assert.equal(match.players[0].attackCooldownTurns, 2);
  const blockedTurn2 = initiateAttack(match, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.equal(blockedTurn2.players[0].stats.attacksUsed, 1);

  // Thor finishes Turn 2 without attacking -> cooldown decrements 2 -> 1
  match = resolveDiceMove(match, 'standard', 1, 1, 0, 10);
  assert.equal(match.players[0].attackCooldownTurns, 1);
  // Goku rolls Turn 2
  match = resolveDiceMove(match, 'standard', 1, 1, 0, 10);

  // Turn 3: Thor's cooldown is 1 -> still blocked!
  assert.equal(match.activeSlot, 0);
  assert.equal(match.players[0].attackCooldownTurns, 1);
  const blockedTurn3 = initiateAttack(match, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.equal(blockedTurn3.players[0].stats.attacksUsed, 1);

  // Thor finishes Turn 3 without attacking -> cooldown decrements 1 -> 0
  match = resolveDiceMove(match, 'standard', 1, 1, 0, 10);
  assert.equal(match.players[0].attackCooldownTurns, 0);
  // Goku rolls Turn 3
  match = resolveDiceMove(match, 'standard', 1, 1, 0, 10);

  // Turn 4: Thor's cooldown is 0 -> can attack again!
  assert.equal(match.activeSlot, 0);
  const allowedTurn4 = initiateAttack(match, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.equal(allowedTurn4.players[0].stats.attacksUsed, 2);
  assert.equal(allowedTurn4.players[0].attackCooldownTurns, 2);
});
