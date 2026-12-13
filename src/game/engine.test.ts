import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ATTACK_COOLDOWN_TURNS,
  COLLAPSE_DROP_TILES,
  DEFENDER_ATTACK_LOCKOUT_TURNS,
  HERO_ATTACK_SLOTS,
  HERO_LIST,
  MAX_ROLL_XP,
  MAX_XP,
  SELF_POWER_UPS,
  SPECIAL_TILES,
  SPECIAL_TILE_MAP,
  WIN_TILE,
  getHeroAttacks,
} from './catalog';
import {
  CLASH_KNOCKBACK_TILES,
  activateHeroSignature,
  calculateRollXp,
  canPlayerActivateSignature,
  canPlayerAttackNow,
  chooseAiAttackSelection,
  chooseAiDiceMode,
  createInitialMatch,
  endTurn,
  getTileCoordinates,
  getVitalityStatus,
  initiateAttack,
  previewAttackOutcome,
  resolveDiceMove,
  setDiceMode,
  shouldAiUseSignature,
} from './engine';
import { SAVE_SCHEMA_VERSION, migrateMatchSnapshot } from './storage';

test('10x10 Boustrophedon serpentine coordinates map correctly', () => {
  const t1 = getTileCoordinates(1);
  const t10 = getTileCoordinates(10);
  const t11 = getTileCoordinates(11);
  const t20 = getTileCoordinates(20);
  const t100 = getTileCoordinates(100);

  assert.equal(t1.row, 9);
  assert.equal(t1.col, 0);
  assert.equal(t10.row, 9);
  assert.equal(t10.col, 9);
  assert.equal(t11.row, 8);
  assert.equal(t11.col, 9);
  assert.equal(t20.row, 8);
  assert.equal(t20.col, 0);
  assert.equal(t100.row, 0);
  assert.equal(t100.col, 0);
});

test('board special tiles ONLY contain Boost/Heal (self) and Hazard — zero attacks, zero defenses', () => {
  assert.ok(SPECIAL_TILES.length >= 30, 'Board should have rich special tile coverage');
  for (const tile of SPECIAL_TILES) {
    assert.ok(
      tile.category === 'self' || tile.category === 'hazard',
      `Unexpected tile category ${String(tile.category)} on tile ${tile.tile}`
    );
  }

  // Verify big +20 Hyper Warp tiles exist on the board
  const plus20Tiles = SPECIAL_TILES.filter(
    (t) => t.category === 'self' && SELF_POWER_UPS[t.powerId]?.advanceSpaces === 20
  );
  assert.ok(plus20Tiles.length >= 2, 'Board should include +20 Hyper Warp boost tiles');

  // Verify pure health tiles exist on the board
  const healTiles = SPECIAL_TILES.filter(
    (t) => t.category === 'self' && (SELF_POWER_UPS[t.powerId]?.healHp ?? 0) >= 25
  );
  assert.ok(healTiles.length >= 4, 'Board should include big Health Restore tiles');

  // Increased heal coverage: many self tiles grant HP
  const allHealTiles = SPECIAL_TILES.filter(
    (t) => t.category === 'self' && (SELF_POWER_UPS[t.powerId]?.healHp ?? 0) > 0
  );
  assert.ok(allHealTiles.length >= 16, 'Board should include at least 16 HP-granting heal tiles');
  assert.equal(SPECIAL_TILE_MAP[21]?.powerId, 'vitality_surge');
  assert.equal(SPECIAL_TILE_MAP[31]?.powerId, 'med_bay');
  assert.equal(SPECIAL_TILE_MAP[45]?.powerId, 'storm_surge');
  assert.equal(SPECIAL_TILE_MAP[54]?.powerId, 'med_bay');
  assert.equal(SPECIAL_TILE_MAP[70]?.powerId, 'storm_surge');
  assert.equal(SPECIAL_TILE_MAP[93]?.powerId, 'vitality_surge');
});

test('landing on +20 Hyper Warp tile moves player forward by 20 spaces', () => {
  let state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].tile = 8; // Roll 4 -> lands on Tile 12 (hyper_warp +20 -> Tile 32)
  assert.equal(SPECIAL_TILE_MAP[12]?.powerId, 'hyper_warp');

  const { nextState, movePath } = resolveDiceMove(state, 4);
  assert.equal(nextState.players[0].tile, 32);
  assert.equal(movePath[movePath.length - 1], 32);
  assert.ok(nextState.players[0].xp > 0, 'Rolling and boosting should charge Power XP');
});

test('landing on Health tile restores HP up to maxHp', () => {
  let state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].tile = 20;
  state.players[0].hp = 60;
  // Roll 3 -> Tile 23 (senzu_bean: +35 HP)
  assert.equal(SPECIAL_TILE_MAP[23]?.powerId, 'senzu_bean');

  const { nextState } = resolveDiceMove(state, 3);
  assert.equal(nextState.players[0].tile, 23);
  assert.equal(nextState.players[0].hp, 95);
});

test('landing on Hazard tile drains HP and knocks player back', () => {
  let state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].tile = 13;
  state.players[0].hp = 100;
  // Roll 3 -> Tile 16 (loki_trap: -15 HP, -5 spaces -> Tile 11)
  assert.equal(SPECIAL_TILE_MAP[16]?.powerId, 'loki_trap');

  const { nextState } = resolveDiceMove(state, 3);
  assert.equal(nextState.players[0].hp, 85);
  assert.equal(nextState.players[0].tile, 11);
});

test('Hero XP attack reduces rival HP, knocks rival down tiles, and applies passives (no defenses)', () => {
  let state = createInitialMatch('thor', 'captain', 'pvp');
  state.players[0].xp = 70;
  state.players[1].tile = 40;
  state.players[1].hp = 115;

  // Thor Stormbreaker Cleave: 35 base + 5 Thor passive = 40 raw -> Captain America 20% grit = 32 dmg, -7 tiles
  const next = initiateAttack(state, { source: 'hero', attackId: 'thor_stormbreaker_cleave' });

  assert.equal(next.players[0].xp, 0);
  assert.equal(next.players[0].attackCooldown, ATTACK_COOLDOWN_TURNS);
  assert.equal(next.players[1].hp, 83);
  assert.equal(next.players[1].tile, 33);
  assert.equal(next.lastAttackOutcome?.outcome, 'hit');
  assert.equal(next.lastAttackOutcome?.defenderStartTile, 40);
  assert.equal(next.lastAttackOutcome?.defenderEndTile, 33);
});

test('Health Collapse drops rival by 20 tiles and revives with Second Wind', () => {
  let state = createInitialMatch('goku', 'thor', 'pvp');
  state.players[0].xp = 95;
  state.players[1].tile = 60;
  state.players[1].hp = 35;

  // Goku Spirit Bomb: 50 HP damage, -10 knockback (60 -> 50), HP hits 0 -> 20-tile collapse (50 -> 30)!
  const next = initiateAttack(state, { source: 'hero', attackId: 'goku_spirit_bomb' });

  assert.equal(next.lastAttackOutcome?.outcome, 'collapse');
  assert.equal(next.players[1].tile, 30);
  assert.equal(next.players[1].hp, 60);
  assert.equal(next.players[1].collapses, 1);
});

test('Health Collapse drop is capped at 20 tiles and floor-clamped at Tile 1', () => {
  // High tile: knockback to 75, collapse drops exactly 20 -> 55 (never 50%)
  let state = createInitialMatch('goku', 'thor', 'pvp');
  state.players[0].xp = 95;
  state.players[1].tile = 85;
  state.players[1].hp = 35;
  let next = initiateAttack(state, { source: 'hero', attackId: 'goku_spirit_bomb' });
  assert.equal(next.lastAttackOutcome?.outcome, 'collapse');
  assert.equal(next.players[1].tile, 55);
  assert.equal(next.players[1].tile, 75 - COLLAPSE_DROP_TILES);
  assert.equal(next.players[1].collapses, 1);

  // Low tile: knockback to 5, collapse would go below 1 -> clamped at Tile 1
  state = createInitialMatch('goku', 'thor', 'pvp');
  state.players[0].xp = 95;
  state.players[1].tile = 15;
  state.players[1].hp = 35;
  next = initiateAttack(state, { source: 'hero', attackId: 'goku_spirit_bomb' });
  assert.equal(next.lastAttackOutcome?.outcome, 'collapse');
  assert.equal(next.players[1].tile, 1);
  assert.equal(next.players[1].hp, 60);
  assert.equal(next.players[1].collapses, 1);
});

test('attack preview collapseTile equals knockbackTile minus COLLAPSE_DROP_TILES clamped at 1', () => {
  const state = createInitialMatch('goku', 'thor', 'pvp');
  state.players[0].xp = 95;
  state.players[1].tile = 60;
  state.players[1].hp = 35;

  const preview = previewAttackOutcome(state, { source: 'hero', attackId: 'goku_spirit_bomb' });
  assert.ok(preview);
  assert.equal(preview.willCollapse, true);
  const knockbackTile = Math.max(1, preview.defenderStartTile - preview.projectedKnockback);
  assert.equal(preview.collapseTile, Math.max(1, knockbackTile - COLLAPSE_DROP_TILES));
  assert.equal(preview.collapseTile, 30);

  const lowState = createInitialMatch('goku', 'thor', 'pvp');
  lowState.players[0].xp = 95;
  lowState.players[1].tile = 15;
  lowState.players[1].hp = 35;
  const lowPreview = previewAttackOutcome(lowState, {
    source: 'hero',
    attackId: 'goku_spirit_bomb',
  });
  assert.ok(lowPreview);
  assert.equal(lowPreview.willCollapse, true);
  assert.equal(lowPreview.collapseTile, 1);
});

test('Hero Attack lifesteal heals attacker by damage dealt capped at maxHp', () => {
  let state = createInitialMatch('thor', 'captain', 'pvp');
  state.players[0].xp = 70;
  state.players[0].hp = 60;
  state.players[1].tile = 40;
  state.players[1].hp = 115;

  // Thor Stormbreaker Cleave vs Captain America: 32 damage dealt -> Thor heals 32
  const next = initiateAttack(state, { source: 'hero', attackId: 'thor_stormbreaker_cleave' });
  assert.equal(next.players[1].hp, 83);
  assert.equal(next.players[0].hp, 92);
  assert.ok(next.lastAttackOutcome?.detail.includes('Drained +32 HP'));
  assert.ok(next.logs[0].message.includes('+32 HP drained'));

  // Cap: attacker near full HP only heals up to maxHp
  state = createInitialMatch('thor', 'captain', 'pvp');
  state.players[0].xp = 70;
  state.players[0].hp = 100;
  state.players[1].tile = 40;
  state.players[1].hp = 115;
  const capped = initiateAttack(state, { source: 'hero', attackId: 'thor_stormbreaker_cleave' });
  assert.equal(capped.players[0].hp, capped.players[0].maxHp);
  assert.ok(capped.players[0].hp <= capped.players[0].maxHp);
  assert.ok(capped.lastAttackOutcome?.detail.includes('Drained +10 HP'));
});

test('Hero Attack lifesteal grants 0 at full HP (no overheal, no drain mention)', () => {
  const state = createInitialMatch('thor', 'captain', 'pvp');
  state.players[0].xp = 70;
  state.players[1].tile = 40;
  state.players[1].hp = 115;

  const next = initiateAttack(state, { source: 'hero', attackId: 'thor_stormbreaker_cleave' });
  assert.equal(next.players[0].hp, next.players[0].maxHp);
  assert.ok(next.players[0].hp <= next.players[0].maxHp);
  assert.equal(next.lastAttackOutcome?.detail.includes('Drained'), false);
});

test('Hero Clash lifesteal heals the moving attacker by clash damage', () => {
  const state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].tile = 47;
  state.players[0].hp = 50;
  state.players[1].tile = 50;
  state.players[1].hp = 100;

  const { nextState, clashTriggered, clashDamage } = resolveDiceMove(state, 3);
  assert.equal(clashTriggered, true);
  assert.equal(clashDamage, 10);
  assert.equal(nextState.players[1].hp, 90);
  assert.equal(nextState.players[0].hp, 60);
  assert.ok(nextState.lastEventBanner?.detail.includes('Drained +10 HP'));
  assert.ok(nextState.logs.some((l) => l.message.includes('+10 HP drained')));
});

test('Batman signature strike lifesteal heals Batman by reduced damage dealt', () => {
  const state = createInitialMatch('batman', 'goku', 'pvp');
  state.players[0].hp = 50;
  state.players[1].tile = 50;
  state.players[1].hp = 105;

  const { nextState } = activateHeroSignature(state);
  assert.equal(nextState.players[1].hp, 85);
  assert.equal(nextState.players[1].tile, 46);
  assert.equal(nextState.players[0].hp, 70);
  assert.ok(nextState.lastEventBanner?.detail.includes('Drained +20 HP'));
  assert.ok(nextState.logs.some((l) => l.message.includes('Drained +20 HP')));
});

test('attack preview warns when knocking rival onto a +20 Hyper Warp boost tile', () => {
  const state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].xp = 30;
  state.players[1].tile = 16; // Mjolnir Toss knocks back 4 -> Tile 12 (Hyper Warp +20!)

  const preview = previewAttackOutcome(state, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.ok(preview);
  assert.equal(preview.defenderEndTile, 12);
  assert.equal(preview.landingTileCategory, 'self');
  assert.ok(preview.warningText?.includes('Hyper Warp'));
});

test('turn rule: attacking consumes the turn (either attack or roll dice, not both)', () => {
  let state = createInitialMatch('batman', 'goku', 'pvp');
  state.players[0].xp = 50;
  state.players[1].tile = 25;

  // P1 attacks on Turn 1 -> immediately ends turn & passes control to P2 (cannot also roll dice)
  state = initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' });
  assert.equal(state.activePlayerIndex, 1, 'Attacking must pass turn to rival');
  assert.equal(state.turnNumber, 2);
  assert.equal(state.turnHasRolled, false);
});

test('turn rule: rolling a 6 (bonus roll) blocks attacking in the same turn', () => {
  let state = createInitialMatch('batman', 'goku', 'ai');
  state.players[0].xp = 60;
  state.players[1].tile = 30;

  // P1 rolls 6 -> bonus roll keeps P1 active, but turnHasRolled blocks attacking
  const { nextState, bonusRoll } = resolveDiceMove(state, 6);
  assert.equal(bonusRoll, true);
  assert.equal(nextState.activePlayerIndex, 0);
  assert.equal(nextState.turnHasRolled, true);
  assert.equal(canPlayerAttackNow(nextState, 0), false);
  assert.equal(
    initiateAttack(nextState, { source: 'hero', attackId: 'bat_twin_batarangs' }),
    nextState,
    'Attacking after rolling in the same turn must be blocked'
  );
  assert.equal(chooseAiAttackSelection(nextState), null);
});

test('4-turn attack cooldown blocks back-to-back attacks and decrements cleanly across turns', () => {
  let state = createInitialMatch('batman', 'goku', 'pvp');
  state.players[0].xp = 100;
  state.players[1].tile = 30;

  // Attack 1 succeeds -> cooldown = 4 and turn passes to P2
  state = initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' });
  assert.equal(state.players[0].attackCooldown, 4);
  assert.equal(state.players[0].attackCooldown, ATTACK_COOLDOWN_TURNS);
  assert.equal(state.activePlayerIndex, 1);

  // Return to P1 turn (cooldown ticks 4 -> 3)
  state = endTurn(state, 0);
  assert.equal(state.players[0].attackCooldown, 3);
  assert.equal(
    initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' }),
    state,
    'Attack must still be blocked when cooldown is 3'
  );

  // Another full cycle (cooldown ticks 3 -> 2)
  state = endTurn(state, 1);
  state = endTurn(state, 0);
  assert.equal(state.players[0].attackCooldown, 2);
  assert.equal(
    initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' }),
    state,
    'Attack must still be blocked when cooldown is 2'
  );

  // Another full cycle (cooldown ticks 2 -> 1)
  state = endTurn(state, 1);
  state = endTurn(state, 0);
  assert.equal(state.players[0].attackCooldown, 1);
  assert.equal(
    initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' }),
    state,
    'Attack must still be blocked when cooldown is 1'
  );

  // Another full cycle (cooldown ticks 1 -> 0)
  state = endTurn(state, 1);
  state = endTurn(state, 0);
  assert.equal(state.players[0].attackCooldown, 0);

  const allowedAgain = initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' });
  assert.notEqual(allowedAgain, state);
  assert.equal(allowedAgain.players[0].attackCooldown, 4);
  assert.equal(allowedAgain.activePlayerIndex, 1);
});

test('defender cannot attack for one turn after being attacked, then can attack again', () => {
  let state = createInitialMatch('batman', 'thor', 'ai');
  state.players[0].xp = 50;
  state.players[1].xp = 50;
  state.players[1].tile = 30;

  // P1 attacks P2 with a non-stun attack -> P2 is locked out for their next turn
  state = initiateAttack(state, { source: 'hero', attackId: 'bat_twin_batarangs' });
  assert.equal(state.activePlayerIndex, 1);
  assert.equal(state.players[1].attackCooldown, 1);
  assert.equal(state.players[1].attackCooldown, DEFENDER_ATTACK_LOCKOUT_TURNS);
  assert.equal(state.players[1].skipTurns, 0, 'Lockout must not stun/skip the defender turn');
  assert.equal(canPlayerAttackNow(state, 1), false);
  assert.equal(chooseAiAttackSelection(state), null, 'Locked-out AI must not choose an attack');
  assert.equal(
    initiateAttack(state, { source: 'hero', attackId: 'thor_mjolnir_toss' }),
    state,
    'Defender attack must be blocked during the lockout turn'
  );

  // P2 can still roll dice during the lockout (Tile 26 -> 27, neutral)
  const { nextState: rolledState, rawRoll } = resolveDiceMove(state, 1);
  assert.equal(rawRoll, 1);
  assert.equal(rolledState.players[1].tile, 27);
  assert.equal(rolledState.activePlayerIndex, 0);

  // Cycle back to P2: lockout ticks 1 -> 0 and P2 can attack again
  state = endTurn(rolledState, 1);
  assert.equal(state.players[1].attackCooldown, 0);
  assert.equal(canPlayerAttackNow(state, 1), true);

  const allowedAgain = initiateAttack(state, { source: 'hero', attackId: 'thor_mjolnir_toss' });
  assert.notEqual(allowedAgain, state);
  assert.equal(allowedAgain.players[1].attackCooldown, ATTACK_COOLDOWN_TURNS);
  assert.equal(allowedAgain.activePlayerIndex, 0);
});

test('stunned player is blocked from attacking (both human and AI) and skips next roll', () => {
  let state = createInitialMatch('thor', 'goku', 'ai');
  state.players[0].xp = 50;
  state.players[1].xp = 90;
  state.players[1].tile = 25;

  // Thor uses Thunder Shock (skipTurn: true) -> automatically passes turn to Goku (index 1)
  state = initiateAttack(state, { source: 'hero', attackId: 'thor_thunder_shock' });
  assert.equal(state.players[1].skipTurns, 1);
  assert.equal(state.activePlayerIndex, 1);

  assert.equal(chooseAiAttackSelection(state), null, 'Stunned AI must not choose an attack');
  assert.equal(
    initiateAttack(state, { source: 'hero', attackId: 'goku_ki_volley' }),
    state,
    'Stunned player must be blocked from attacking'
  );

  // Resolve stunned turn -> skips roll and passes turn back to Thor
  const { nextState, rawRoll } = resolveDiceMove(state);
  assert.equal(rawRoll, 0);
  assert.equal(nextState.players[1].skipTurns, 0);
  assert.equal(nextState.activePlayerIndex, 0);
});

test('Extra Dice Modes default OFF and prevent Dash/Precision selection when disabled', () => {
  let state = createInitialMatch('thor', 'goku', 'ai');
  assert.equal(state.diceModesEnabled, false);

  state = setDiceMode(state, 'dash');
  assert.equal(state.selectedDiceMode, 'standard');

  state.players[1].tile = 98;
  state.activePlayerIndex = 1;
  assert.equal(chooseAiDiceMode(state), 'standard');
});

test('reaching Tile 100 via roll or Hero Signature triggers victory', () => {
  let state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].tile = 95;
  const { nextState } = activateHeroSignature(state); // Thor +8 -> Tile 100
  assert.equal(nextState.players[0].tile, WIN_TILE);
  assert.equal(nextState.phase, 'victory');
  assert.equal(nextState.winnerIndex, 0);
});

test('every dice roll grants at most 10 Power XP across all heroes and rolls 1-6', () => {
  for (const hero of HERO_LIST) {
    for (let roll = 1; roll <= 6; roll++) {
      const xp = calculateRollXp(roll, hero.id);
      assert.ok(
        xp >= 1 && xp <= MAX_ROLL_XP,
        `Expected ${hero.id} roll ${roll} XP (${xp}) to be between 1 and ${MAX_ROLL_XP}`
      );
    }

    // Verify full resolveDiceMove on a neutral tile (Tile 1 -> roll 6 lands on Tile 7 which is boost,
    // so start at Tile 10 and roll 6 -> lands on Tile 16 hazard; start at Tile 14 and roll 6 -> Tile 20 neutral!)
    const state = createInitialMatch(hero.id, 'thor', 'pvp');
    state.players[0].tile = 14;
    const startXp = state.players[0].xp;
    const { nextState } = resolveDiceMove(state, 6);
    const gained = nextState.players[0].xp - startXp;
    assert.ok(
      gained >= 1 && gained <= 10,
      `Expected ${hero.id} neutral-tile roll-6 XP gain (${gained}) to be <= 10`
    );
  }

  // Thor rolling 6 gives 8 XP (not enough to immediately unlock 25 XP attack)
  assert.equal(calculateRollXp(6, 'thor'), 8);
  // Spider-Man / Batman rolling 6 hits the exact 10 XP cap
  assert.equal(calculateRollXp(6, 'spider'), 10);
  assert.equal(calculateRollXp(6, 'batman'), 10);
});

test('vitality status maps HP ratios to Healthy (green), Warning (yellow), and Critical (red)', () => {
  const healthy = getVitalityStatus(80, 100);
  assert.equal(healthy.level, 'healthy');
  assert.equal(healthy.label, 'Healthy');
  assert.equal(healthy.strokeHex, '#22c55e');

  const warning = getVitalityStatus(45, 100);
  assert.equal(warning.level, 'warning');
  assert.equal(warning.label, 'Warning');
  assert.equal(warning.strokeHex, '#eab308');

  const critical = getVitalityStatus(20, 100);
  assert.equal(critical.level, 'critical');
  assert.equal(critical.label, 'Critical');
  assert.equal(critical.strokeHex, '#ef4444');
});

test('frozen players are blocked from activating Hero Signatures in engine', () => {
  for (const hero of HERO_LIST) {
    const state = createInitialMatch(hero.id, 'thor', 'ai');
    state.players[0].skipTurns = 1;
    state.players[0].hp = 40;
    state.players[1].tile = 80;

    assert.equal(
      canPlayerActivateSignature(state, 0),
      false,
      `Expected ${hero.id} Signature CTA helper to block frozen player`
    );

    const { nextState, movePath } = activateHeroSignature(state);
    assert.equal(nextState, state, `Expected activateHeroSignature to reject frozen ${hero.id}`);
    assert.equal(movePath.length, 0);
    assert.equal(nextState.players[0].signatureUsed, false);

    // Also verify frozen AI cannot trigger signature
    state.activePlayerIndex = 1;
    state.players[1].skipTurns = 1;
    assert.equal(shouldAiUseSignature(state), false);
  }
});

test('all heroes define the configured HERO_ATTACK_SLOTS attack count', () => {
  for (const hero of HERO_LIST) {
    const attacks = getHeroAttacks(hero.id);
    assert.equal(
      attacks.length,
      HERO_ATTACK_SLOTS,
      `Expected ${hero.id} to have ${HERO_ATTACK_SLOTS} attacks`
    );
  }
});

test('migrateMatchSnapshot upgrades legacy v1/v2 snapshots to current schema version', () => {
  const legacyV2 = {
    schemaVersion: 2,
    savedAt: 1700000000000,
    p1Hero: 'thor',
    p2Hero: 'goku',
    gameMode: 'ai',
    match: {
      turnNumber: 6,
      activePlayerIndex: 0,
      turnHasRolled: false,
      phase: 'idle',
      selectedDiceMode: 'dash', // legacy flag with diceModesEnabled omitted
      players: [
        { heroId: 'thor', tile: 34, hp: 90, xp: 120 },
        { heroId: 'goku', tile: 28, hp: 85, xp: 40, isAI: true },
      ],
    },
  };

  const migrated = migrateMatchSnapshot(legacyV2);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(migrated.diceModesEnabled, false);
  assert.equal(migrated.match.selectedDiceMode, 'standard');
  assert.equal(migrated.match.players[0].xp, MAX_XP);
  assert.equal(migrated.match.players[1].isAI, true);

  assert.equal(migrateMatchSnapshot({ schemaVersion: 999, match: legacyV2.match }), null);
  assert.equal(migrateMatchSnapshot({ schemaVersion: 2, match: { players: [] } }), null);

  // A stale player flag must not override the saved game mode.
  const staleFlags = {
    ...legacyV2,
    match: {
      ...legacyV2.match,
      players: [
        { heroId: 'thor', tile: 34, hp: 90, xp: 120, isAI: true },
        { heroId: 'goku', tile: 28, hp: 85, xp: 40, isAI: false },
      ],
    },
  };
  const repaired = migrateMatchSnapshot(staleFlags);
  assert.ok(repaired);
  assert.equal(repaired.match.players[0].isAI, false);
  assert.equal(repaired.match.players[1].isAI, true);
});

test('hero clash knocks the rival back 10 tiles and deals 10 HP', () => {
  const state = createInitialMatch('thor', 'goku', 'pvp');
  state.players[0].tile = 47;
  state.players[1].tile = 50;
  state.players[1].hp = 100;

  const { nextState, clashTriggered, clashDamage } = resolveDiceMove(state, 3);

  assert.equal(clashTriggered, true);
  assert.equal(clashDamage, 10);
  assert.equal(nextState.players[0].tile, 50);
  assert.equal(nextState.players[1].tile, 50 - CLASH_KNOCKBACK_TILES);
  assert.equal(nextState.players[1].hp, 90);
  assert.equal(nextState.players[0].hp, nextState.players[0].maxHp);
  assert.equal(CLASH_KNOCKBACK_TILES, 10);
});
