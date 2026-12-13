import { useRef } from 'react';
import {
  BookOpen,
  FlipVertical2,
  Pause,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AttackClashOverlay } from './components/AttackClashOverlay';
import { DiceThrowOverlay } from './components/DiceThrowOverlay';
import { HeroBoard } from './components/HeroBoard';
import { HeroInspectorModal } from './components/HeroInspectorModal';
import { MobilePowerDrawer } from './components/MobilePowerDrawer';
import { CodexModal, PauseModal, VictoryModal } from './components/Modals';
import { PlayerDock } from './components/PlayerDock';
import { TitleScreen } from './components/TitleScreen';
import { HEROES } from './game/catalog';
import { useAiTurn } from './hooks/useAiTurn';
import { useGameFlow } from './hooks/useGameFlow';
import { useMediaQuery } from './hooks/useMediaQuery';

export function App() {
  const {
    screen,
    p1Hero,
    setP1Hero,
    p2Hero,
    setP2Hero,
    gameMode,
    setGameMode,
    diceModesEnabled,
    setDiceModesEnabled,
    match,
    setMatch,
    displayTiles,
    hoppingPlayer,
    hitPlayer,
    isAnimating,
    isRollingDie,
    rollingPlayerIndex,
    playerDieValues,
    activeDiceThrow,
    selectedAttack,
    setSelectedAttack,
    attackBeam,
    movementTrail,
    attackClash,
    highlightTiles,
    shaking,
    muted,
    codexOpen,
    setCodexOpen,
    pauseMenuOpen,
    setPauseMenuOpen,
    isModalPaused,
    flipP2Tabletop,
    setFlipP2Tabletop,
    inspectedPlayerIndex,
    setInspectedPlayerIndex,
    mobileDrawerPlayer,
    setMobileDrawerPlayer,
    savedMatch,
    pwaPrompt,
    updateWaiting,
    toastNotice,
    attackPreview,
    schedule,
    cancelTask,
    startNewMatch,
    handleResumeSavedMatch,
    handleDiscardSavedMatch,
    handleInstallPwa,
    handleApplySwUpdate,
    handleToggleMute,
    handleSelectDiceMode,
    handleRollDice,
    handleLaunchAttack,
    handleActivateSignature,
    handleBackToTitle,
    handleEndGame,
    skipDiceThrow,
    dismissAttackClash,
  } = useGameFlow();

  const appRootRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  useAiTurn({
    screen,
    isAnimating,
    isModalPaused,
    match,
    setMatch,
    schedule,
    cancelTask,
    onRollDice: handleRollDice,
    onActivateSignature: handleActivateSignature,
    onLaunchAttack: handleLaunchAttack,
  });

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          p1Hero={p1Hero}
          p2Hero={p2Hero}
          mode={gameMode}
          diceModesEnabled={diceModesEnabled}
          onSelectP1={setP1Hero}
          onSelectP2={setP2Hero}
          onSelectMode={setGameMode}
          onToggleDiceModes={() => setDiceModesEnabled((prev) => !prev)}
          onStartMatch={() => startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled)}
          onOpenCodex={() => setCodexOpen(true)}
          savedMatch={savedMatch}
          onResumeMatch={handleResumeSavedMatch}
          onDiscardSavedMatch={handleDiscardSavedMatch}
          canInstallPwa={Boolean(pwaPrompt)}
          onInstallPwa={handleInstallPwa}
        />
        <CodexModal open={codexOpen} onClose={() => setCodexOpen(false)} />
      </>
    );
  }

  const activePlayer = match.players[match.activePlayerIndex];
  const activeHero = HEROES[activePlayer.heroId];
  const isP1Turn = match.activePlayerIndex === 0;
  const banner = match.lastEventBanner;

  const bannerStyle =
    banner?.tone === 'boost'
      ? 'border-emerald-400/35 bg-emerald-950/45 text-emerald-100'
      : banner?.tone === 'attack'
      ? 'border-rose-400/35 bg-rose-950/45 text-rose-100'
      : banner?.tone === 'hazard'
      ? 'border-fuchsia-400/35 bg-fuchsia-950/45 text-fuchsia-100'
      : banner?.tone === 'collapse'
      ? 'border-red-400/50 bg-red-950/60 text-red-100'
      : banner?.tone === 'victory'
      ? 'border-amber-400/50 bg-amber-950/50 text-amber-100'
      : 'border-white/10 bg-[#121926] text-slate-100';

  return (
    <div
      ref={appRootRef}
      id="app-root"
      tabIndex={-1}
      className="tabletop-surface flex h-[100dvh] w-full flex-col overflow-hidden px-2 py-1.5 sm:px-3 sm:py-2 touch-manipulation safe-top safe-bottom focus:outline-none"
    >
      {/* Slim Top Bar */}
      <div className="mx-auto mb-1.5 flex w-full max-w-[1600px] shrink-0 items-center justify-between gap-2 md:gap-3">
        <div className="flex shrink-0 items-baseline gap-2 xl:gap-3">
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-wider text-white whitespace-nowrap">
            HERO ASCENT
          </span>
          <span className="text-[11px] sm:text-xs text-slate-400 whitespace-nowrap">
            <span className="sm:hidden font-mono-num">
              T{match.turnNumber} ·{' '}
              <strong className={isP1Turn ? 'text-amber-300' : 'text-sky-300'}>
                {activeHero.name.split(' ')[0]}
              </strong>
            </span>
            <span className="hidden sm:inline">
              Turn <strong className="font-mono-num text-slate-100">{match.turnNumber}</strong> ·{' '}
              <strong className={isP1Turn ? 'text-amber-300' : 'text-sky-300'}>
                {activePlayer.isAI ? 'AI' : `P${match.activePlayerIndex + 1}`} · {activeHero.name}
              </strong>
            </span>
          </span>
        </div>

        {/* Center Event Banner (md+) */}
        {banner && (
          <div
            data-testid="event-banner"
            className={`hidden md:flex min-w-0 max-w-2xl flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-1 text-xs ${bannerStyle}`}
          >
            <span className="shrink-0 font-semibold">{banner.title}</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="min-w-0 truncate opacity-85">{banner.detail}</span>
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {updateWaiting && (
            <button
              type="button"
              onClick={handleApplySwUpdate}
              className="flex h-8 items-center gap-1 rounded-lg bg-emerald-400 px-2.5 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Update
            </button>
          )}

          {gameMode === 'pvp' && (
            <button
              type="button"
              onClick={() => setFlipP2Tabletop((prev) => !prev)}
              aria-label="Flip Player 2 panel 180 degrees for face-to-face tablet play"
              aria-pressed={flipP2Tabletop}
              title="Tabletop 180° Flip for Player 2"
              className={`hidden md:flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                flipP2Tabletop
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                  : 'border-white/12 bg-[#121926] text-slate-300 hover:border-amber-400/50 hover:text-white'
              }`}
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
              <span>Flip P2</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            data-testid="mute-btn"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            title="Power Codex & Rules (H)"
            className="flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#121926] px-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Codex</span>
          </button>

          <button
            type="button"
            onClick={() => setPauseMenuOpen(true)}
            data-testid="menu-btn"
            aria-label="Open pause menu"
            title="Pause Menu (Esc)"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact Mobile Event Strip (< md) */}
      {banner && (
        <div
          className={`mb-1.5 flex shrink-0 md:hidden items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] leading-tight ${bannerStyle}`}
        >
          <span className="shrink-0 font-semibold">{banner.title}</span>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span className="min-w-0 truncate opacity-85">{banner.detail}</span>
        </div>
      )}

      {/* Main Responsive Arena Grid: Slim Left Player Rail (md+) + Expanded Full-Height Board */}
      <div className="mx-auto flex-1 min-h-0 w-full max-w-[1600px] flex flex-col md:grid md:grid-cols-[242px_minmax(0,1fr)] lg:grid-cols-[254px_minmax(0,1fr)] xl:grid-cols-[266px_minmax(0,1fr)] gap-1.5 sm:gap-2 md:gap-3 overflow-hidden">
      {/* Mobile Portrait Top P2 Dock (< md) */}
      {!isDesktop && (
        <div className="shrink-0">
          <PlayerDock
            variant="mobile"
            player={match.players[1]}
            match={match}
            isActive={match.activePlayerIndex === 1}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 1}
            dieValue={playerDieValues[1]}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />
        </div>
      )}

      {/* Left-Side Combined Player Column (md+) */}
      {isDesktop && (
        <div
          data-testid="left-player-sidebar"
          className="flex flex-col gap-2 min-h-0 overflow-y-auto overflow-x-hidden"
        >
          <PlayerDock
            variant="sidebar"
            player={match.players[0]}
            match={match}
            isActive={match.activePlayerIndex === 0}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 0}
            dieValue={playerDieValues[0]}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />

          <PlayerDock
            variant="sidebar"
            player={match.players[1]}
            match={match}
            isActive={match.activePlayerIndex === 1}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 1}
            dieValue={playerDieValues[1]}
            flipTabletop={gameMode === 'pvp' && flipP2Tabletop}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />

          <div className="shrink-0 flex items-center justify-between gap-2 px-2 py-1 rounded-lg border border-white/[0.06] bg-[#0B1019]/80 text-[10px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="h-2 w-2 rounded-[2px] bg-emerald-400" />
              Boost / Heal
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="h-2 w-2 rounded-[2px] bg-fuchsia-400" />
              Hazard Trap
            </span>
          </div>
        </div>
      )}

        {/* Expanded Board Area */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center relative">
          {attackPreview && (
            <div
              className="hidden md:flex absolute top-2 left-1/2 -translate-x-1/2 z-35 items-center gap-3 px-3.5 py-1.5 rounded-lg bg-rose-950/92 border border-rose-400/60 text-xs shadow-2xl whitespace-nowrap pointer-events-none"
              data-testid="attack-preview-banner"
            >
              <span className="font-bold text-white">
                {attackPreview.attack.icon} {attackPreview.attack.name}:
              </span>
              <span className="font-mono-num font-bold text-rose-200">
                -{attackPreview.projectedDamage} HP · T{attackPreview.defenderStartTile} → T
                {attackPreview.defenderEndTile}
              </span>
              {attackPreview.advantageText && (
                <span className="font-semibold text-emerald-300">
                  {attackPreview.advantageText}
                </span>
              )}
              {attackPreview.warningText && (
                <span className="font-semibold text-amber-300">
                  ⚠️ {attackPreview.warningText}
                </span>
              )}
            </div>
          )}

          {toastNotice && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-lg bg-[#1A1510]/95 border border-amber-400/60 text-amber-100 text-xs font-bold shadow-2xl whitespace-nowrap">
              {toastNotice}
            </div>
          )}

          <HeroBoard
            match={match}
            displayTiles={displayTiles}
            hoppingPlayer={hoppingPlayer}
            hitPlayer={hitPlayer}
            attackBeam={attackBeam}
            movementTrail={movementTrail}
            attackPreview={attackPreview}
            highlightTiles={highlightTiles}
            shaking={shaking}
          />
        </div>

        {/* Mobile Portrait Bottom P1 Dock (< md) */}
        {!isDesktop && (
          <div className="shrink-0">
            <PlayerDock
              variant="mobile"
              player={match.players[0]}
              match={match}
              isActive={match.activePlayerIndex === 0}
              isAnimating={isAnimating}
              isRollingDie={isRollingDie && rollingPlayerIndex === 0}
              dieValue={playerDieValues[0]}
              onSelectDiceMode={handleSelectDiceMode}
              onRollDice={handleRollDice}
              onActivateSignature={handleActivateSignature}
              onInspectHero={setInspectedPlayerIndex}
              onOpenAttackDrawer={setMobileDrawerPlayer}
            />
          </div>
        )}
      </div>

      {/* Accessible Overlays & Modals */}
      <DiceThrowOverlay
        throwData={activeDiceThrow}
        onSkip={skipDiceThrow}
        fallbackFocusRef={appRootRef}
      />

      <AttackClashOverlay
        clash={attackClash}
        onDismiss={dismissAttackClash}
        fallbackFocusRef={appRootRef}
      />

      {mobileDrawerPlayer !== null && (
        <MobilePowerDrawer
          open={true}
          player={match.players[mobileDrawerPlayer]}
          match={match}
          isActive={match.activePlayerIndex === mobileDrawerPlayer}
          isAnimating={isAnimating}
          selectedAttack={
            match.activePlayerIndex === mobileDrawerPlayer ? selectedAttack : null
          }
          attackPreview={
            match.activePlayerIndex === mobileDrawerPlayer ? attackPreview : null
          }
          onClose={() => setMobileDrawerPlayer(null)}
          onSelectAttack={setSelectedAttack}
          onLaunchAttack={handleLaunchAttack}
        />
      )}

      <HeroInspectorModal
        player={inspectedPlayerIndex !== null ? match.players[inspectedPlayerIndex] : null}
        onClose={() => setInspectedPlayerIndex(null)}
      />

      <VictoryModal
        match={match}
        onRematch={() => startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled)}
        onBackToTitle={handleBackToTitle}
      />

      <CodexModal open={codexOpen} onClose={() => setCodexOpen(false)} />

      <PauseModal
        open={pauseMenuOpen}
        turnNumber={match.turnNumber}
        activeHeroName={activeHero.name}
        gameMode={gameMode}
        flipP2Tabletop={flipP2Tabletop}
        onResume={() => setPauseMenuOpen(false)}
        onToggleFlipP2={() => setFlipP2Tabletop((prev) => !prev)}
        onRestart={() => {
          setPauseMenuOpen(false);
          startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled);
        }}
        onBackToTitle={handleBackToTitle}
        onEndGame={handleEndGame}
      />
    </div>
  );
}

export default App;
