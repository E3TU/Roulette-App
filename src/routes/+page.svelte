<script lang="ts">
  import { unlock, tick, whoosh, win, lose, blip, isMuted, toggleMute } from '#lib/sfx.svelte.js';

  type Colour = 'Black' | 'Red' | 'Green' | 'Purple';

  const itemWidth = 112;
  const gap = 8;
  const visibleCount = 8;
  const step = itemWidth + gap;

  const spinDuration = 1700;
  const travelCells = 40;

  const blackCount = 14;
  const redCount = 14;
  const purpleCount = 2;
  const greenCount = 1;

  const effects: Record<Colour, string> = {
    Black: '#15161a',
    Red: '#b0232c',
    Green: '#1f7a4c',
    Purple: '#5b2a86'
  };

  const payouts: Record<Colour, number> = {
    Black: 2,
    Red: 2,
    Green: 14,
    Purple: 7
  };

  function shuffle<T>(input: T[]): T[] {
    const a = [...input];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildWheel(): Colour[] {
    const first: Colour = Math.random() < 0.5 ? 'Black' : 'Red';
    const second: Colour = first === 'Black' ? 'Red' : 'Black';

    const core: Colour[] = [];
    for (let i = 0; i < blackCount + redCount; i++) {
      core.push(i % 2 === 0 ? first : second);
    }

    const specials: Colour[] = [
      ...Array<Colour>(purpleCount).fill('Purple'),
      ...Array<Colour>(greenCount).fill('Green')
    ];

    const gaps = shuffle(Array.from({ length: core.length + 1 }, (_, i) => i)).slice(
      0,
      specials.length
    );

    const pairs = gaps
      .map((gap, i) => ({ gap, colour: specials[i] }))
      .sort((a, b) => b.gap - a.gap);

    const wheel = [...core];
    for (const { gap, colour } of pairs) wheel.splice(gap, 0, colour);

    if (wheel[0] === wheel[wheel.length - 1]) {
      const cut = wheel.findIndex((c, i) => i > 0 && c !== wheel[i - 1]);
      if (cut > 0) return [...wheel.slice(cut), ...wheel.slice(0, cut)];
    }

    return wheel;
  }

  const wheel = buildWheel();

  const colours: Colour[] = ['Black', 'Red', 'Green', 'Purple'];
  const startingBalance = 100;
  const maxBet = 1000;

  let spinning = $state(false);
  let winner = $state<number | null>(null);
  let balance = $state(startingBalance);
  let bet = $state(10);
  let choice = $state<Colour | null>(null);
  let lastDelta = $state(0);
  let x = $state(0);
  let viewportWidth = $state(visibleCount * step);

  const canSpin = $derived(!spinning && choice !== null && bet > 0 && bet <= balance);
  const broke = $derived(balance <= 0);

  const total = wheel.length * step;
  const wrap = (v: number) => ((v % total) + total) % total;
  const colourAt = (slot: number) => wheel[slot % wheel.length];

  const copies = $derived(Math.max(2, Math.ceil(viewportWidth / total) + 1));
  const track = $derived(Array.from({ length: copies * wheel.length }, (_, i) => i));
  const activeSlot = $derived(Math.round((x + viewportWidth / 2 - itemWidth / 2) / step));

  const centredX = (i: number) => i * step + itemWidth / 2 - viewportWidth / 2;

  const easeOutQuad = (t: number) => 1 - (1 - t) ** 2;

  let rafId = 0;

  function setBet(value: number) {
    blip();
    bet = Math.min(maxBet, balance, Math.max(1, Math.floor(value) || 1));
  }

  function pick(colour: Colour) {
    blip();
    choice = colour;
  }

  function resetBalance() {
    blip();
    balance = startingBalance;
    winner = null;
    lastDelta = 0;
  }

  function spin(target = Math.floor(Math.random() * wheel.length)) {
    if (!canSpin || choice === null) return;

    unlock();
    whoosh();

    spinning = true;
    winner = null;
    lastDelta = 0;

    const stake = bet;
    const picked = choice;
    balance -= stake;

    let d = wrap(centredX(target)) - x;
    if (d < 0) d += total;
    while (d < travelCells * step) d += total;

    const from = x;
    const t0 = performance.now();

    const finish = () => {
      const color = wheel[target];
      const won = color === picked;
      const returned = won ? stake * payouts[color] : 0;
      balance += returned;
      lastDelta = returned - stake;
      spinning = false;
      winner = target;
      if (won) win();
      else lose();
    };

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      x = wrap(from + d);
      finish();
      return;
    }

    const tick_ = (now: number) => {
      const p = Math.min(1, (now - t0) / spinDuration);
      x = wrap(from + d * easeOutQuad(p));
      tick();
      if (p < 1) rafId = requestAnimationFrame(tick_);
      else finish();
    };

    rafId = requestAnimationFrame(tick_);
  }

  $effect(() => () => cancelAnimationFrame(rafId));
</script>

<div class="container">
  <button
    class="mute"
    onclick={toggleMute}
    aria-label={isMuted() ? 'Unmute sounds' : 'Mute sounds'}
    title={isMuted() ? 'Unmute sounds' : 'Mute sounds'}
  >
    {isMuted() ? '🔇' : '🔊'}
  </button>

  <h1>Roulette App</h1>

  <div class="balance">
    Balance: <strong>{balance}</strong>
  </div>

  <div
    class="roulette"
    bind:clientWidth={viewportWidth}
    style:width="{visibleCount * step - gap}px"
  >
    <div class="pointer"></div>

    <div class="track" style:transform="translate3d({-x}px, 0, 0)">
      {#each track as slot (slot)}
        <div
          class="cell"
          style:width="{itemWidth}px"
          style:margin-right="{gap}px"
          style:background={effects[colourAt(slot)]}
          class:active={!spinning && slot === activeSlot}
        >
          {colourAt(slot)}
        </div>
      {/each}
    </div>
  </div>

  <div class="betting">
    <p class="prompt">
      {choice ? `Betting ${bet} on ${choice}` : 'Pick a colour to bet on'}
    </p>
    <div class="choices">
      {#each colours as colour (colour)}
        <button
          class="choice"
          class:selected={choice === colour}
          style:--cell={effects[colour]}
          onclick={() => pick(colour)}
          disabled={spinning || broke}
        >
          {colour} <span class="odds">×{payouts[colour]}</span>
        </button>
      {/each}
    </div>

    <div class="stake">
      <label class="bet-label" for="bet">Your bet</label>
      <div class="stepper">
        <button class="chip minus" onclick={() => setBet(bet - 10)} disabled={spinning || broke}>−10</button>
        <input
          id="bet"
          type="number"
          min="1"
          max={Math.min(maxBet, Math.max(balance, 1))}
          bind:value={bet}
          onblur={() => setBet(bet)}
          disabled={spinning || broke}
        />
        <button class="chip plus" onclick={() => setBet(bet + 10)} disabled={spinning || broke}>+10</button>
      </div>
      <button class="chip all-in" onclick={() => setBet(balance)} disabled={spinning || broke}>All in</button>
    </div>
  </div>

  {#if broke}
    <button class="reset" onclick={resetBalance}>Out of money — Reset balance</button>
  {:else}
    <button onclick={() => spin()} disabled={!canSpin}>
      {spinning ? 'Spinning…' : choice ? `Spin ${bet} on ${choice}` : 'Pick a colour'}
    </button>
  {/if}

  <p class="result">
    {#if winner !== null}
      Result: <strong>{wheel[winner]}</strong> ×{payouts[wheel[winner]]}
      {#if lastDelta > 0}
        · Won <strong class="win">+{lastDelta}</strong>
      {:else}
        · Lost <strong class="lose">{lastDelta}</strong>
      {/if}
    {:else}
      &nbsp;
    {/if}
  </p>
</div>

<style>
  .container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.25rem;
    position: relative;
  }
  .mute {
    position: absolute;
    top: 1rem;
    right: 0;
    padding: 0.4rem 0.6rem;
    background: #2c2c2c;
    font-size: 1.1rem;
    line-height: 1;
  }
  h1 {
    color: var(--white);
    margin-top: 2rem;
    font-size: 3rem;
  }

  .balance {
    color: var(--white);
    font-size: 1.25rem;
  }
  .balance strong {
    color: #f5c542;
  }

  .prompt {
    color: var(--white);
    opacity: 0.85;
    font-size: 1.05rem;
    min-height: 1.3em;
  }

  .bet-label {
    color: var(--white);
    opacity: 0.85;
    font-size: 0.9rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .betting {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }

  .choice {
    padding: 0.6rem 1rem;
    background: var(--cell);
    border: 2px solid transparent;
    border-radius: 12px;
  }
  .choice.selected {
    border-color: #f5c542;
    box-shadow: 0 0 0 2px rgba(245, 197, 66, 0.35);
  }
  .odds {
    opacity: 0.8;
    font-weight: 400;
  }

  .stake {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  .stepper {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .all-in {
    background: #f5c542;
    color: #fff;
  }
  .chip.minus {
    background: #b0232c;
  }
  .chip.plus {
    background: #1f7a4c;
  }
  .stake input {
    width: 6rem;
    padding: 0.5rem 0.75rem;
    border: 0;
    border-radius: 999px;
    text-align: center;
    font: 600 1rem/1 system-ui, sans-serif;
    background: #2c2c2c;
    color: var(--white);
  }
  .chip {
    padding: 0.5rem 0.9rem;
    background: #2c2c2c;
    border-radius: 999px;
    font-size: 0.9rem;
  }
  .chip:not(:disabled):hover {
    filter: brightness(1.2);
  }

  .win {
    color: #f5c542;
  }
  .lose {
    color: #b0232c;
  }

  .roulette {
    position: relative;
    overflow: hidden;
    height: 88px;
    border-radius: 12px;
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
    mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
  }

  .track {
    display: flex;
    will-change: transform;
  }

  .cell {
    flex: 0 0 auto;
    height: 88px;
    display: grid;
    place-items: center;
    font: 600 1rem/1 system-ui, sans-serif;
    color: #fff;
    transition: filter 180ms ease;
    border-radius: 15px;
  }

  .cell.active {
    filter: brightness(1.6);
    box-shadow: inset 0 0 0 3px #f5c542;
  }

  .pointer {
    position: absolute;
    inset-block: 0;
    left: 50%;
    width: 3px;
    margin-left: -1.5px;
    background: #f5c542;
    z-index: 1;
  }

  button {
    padding: 0.75rem 2rem;
    border: 0;
    border-radius: 999px;
    font: 600 1rem/1 system-ui, sans-serif;
    background: #00b606;
    color: #fff;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .reset {
    background: #b0232c;
  }

  .result {
    min-height: 1.5em;
    color: var(--white);
  }
</style>