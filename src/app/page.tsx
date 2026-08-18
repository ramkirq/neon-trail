"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Player = "maverick" | "sundance";
type SoundName = "roll" | "ladder" | "snake" | "win";

const BOARD_SIZE = 100;
const snakes: Record<number, number> = { 98: 78, 95: 75, 92: 72, 66: 46, 48: 26, 36: 6 };
const ladders: Record<number, number> = { 3: 22, 8: 30, 20: 41, 28: 56, 32: 52, 50: 72, 71: 92 };
const numberRows = Array.from({ length: 10 }, (_, row) => {
  const start = 100 - row * 10;
  const rowNumbers = Array.from({ length: 10 }, (_, index) => start - index);
  return row % 2 === 1 ? rowNumbers.reverse() : rowNumbers;
}).flat();

const playerDetails = {
  maverick: { name: "Maverick", color: "red", subtitle: "Player 1", avatar: "M" },
  sundance: { name: "Sundance", color: "blue", subtitle: "Player 2", avatar: "S" },
} as const;

function playSound(name: SoundName, enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const settings: Record<SoundName, { notes: number[]; type: OscillatorType }> = {
    roll: { notes: [180, 230, 280], type: "square" },
    ladder: { notes: [330, 440, 554, 660], type: "triangle" },
    snake: { notes: [260, 180, 120], type: "sawtooth" },
    win: { notes: [392, 494, 587, 784], type: "square" },
  };
  const { notes, type } = settings[name];
  oscillator.type = type;
  oscillator.connect(gain);
  gain.connect(context.destination);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  notes.forEach((note, index) => {
    oscillator.frequency.setValueAtTime(note, context.currentTime + index * 0.08);
  });
  gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + notes.length * 0.08 + 0.16);
  oscillator.start();
  oscillator.stop(context.currentTime + notes.length * 0.08 + 0.18);
  oscillator.addEventListener("ended", () => void context.close());
}

function Car({ color }: { color: "red" | "blue" }) {
  return (
    <svg className={`car car-${color}`} viewBox="0 0 54 38" aria-hidden="true">
      <path d="M11 26 15 13h25l6 13" fill="currentColor" stroke="#2d2015" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M17 14 21 7h13l6 7" fill="currentColor" stroke="#2d2015" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M23 9h9l3 5H20Z" fill="#ffd789" opacity=".8" />
      <path d="M8 25h38v6H8z" fill="currentColor" stroke="#2d2015" strokeWidth="2.5" />
      <circle cx="16" cy="32" r="4" fill="#2d2015" stroke="#f9dfac" strokeWidth="2" />
      <circle cx="39" cy="32" r="4" fill="#2d2015" stroke="#f9dfac" strokeWidth="2" />
      <path d="M46 27h5" stroke="#f9dfac" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  const [positions, setPositions] = useState<Record<Player, number>>({ maverick: 1, sundance: 1 });
  const [turn, setTurn] = useState<Player>("maverick");
  const [dice, setDice] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [winner, setWinner] = useState<Player | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [message, setMessage] = useState("Maverick is up — roll the dice!");
  const [lastMove, setLastMove] = useState<number | null>(null);

  const statusLabel = useMemo(() => winner ? `${playerDetails[winner].name} takes the crown!` : message, [message, winner]);

  const rollDice = useCallback(() => {
    if (rolling || winner) return;
    setRolling(true);
    playSound("roll", soundOn);
    const roll = Math.floor(Math.random() * 6) + 1;
    setDice(roll);
    window.setTimeout(() => {
      setPositions((current) => {
        const currentPosition = current[turn];
        const landed = Math.min(currentPosition + roll, BOARD_SIZE);
        const ladderDestination = ladders[landed];
        const snakeDestination = snakes[landed];
        const destination = ladderDestination ?? snakeDestination ?? landed;
        const next = { ...current, [turn]: destination };
        setLastMove(destination);
        if (ladderDestination) {
          setMessage(`${playerDetails[turn].name} found a shortcut! Up to ${destination}.`);
          playSound("ladder", soundOn);
        } else if (snakeDestination) {
          setMessage(`Whoa! A rattler sent ${playerDetails[turn].name} back to ${destination}.`);
          playSound("snake", soundOn);
        } else if (destination === BOARD_SIZE) {
          setWinner(turn);
          setMessage(`${playerDetails[turn].name} wins the showdown!`);
          playSound("win", soundOn);
        } else {
          const nextTurn = turn === "maverick" ? "sundance" : "maverick";
          setMessage(`${playerDetails[nextTurn].name}'s turn — make it count!`);
        }
        return next;
      });
      setTurn((current) => current === "maverick" ? "sundance" : "maverick");
      setRolling(false);
    }, 540);
  }, [rolling, winner, soundOn, turn]);

  const resetGame = () => {
    setPositions({ maverick: 1, sundance: 1 });
    setTurn("maverick");
    setDice(1);
    setWinner(null);
    setLastMove(null);
    setMessage("Maverick is up — roll the dice!");
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        rollDice();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rollDice]);

  return (
    <main className="game-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">SL</span>
          <div><span className="eyebrow">HIGH NOON ARCADE</span><h1>Snake &amp; Ladder</h1></div>
        </div>
        <div className="top-actions">
          <button className="icon-button" onClick={() => setSoundOn((value) => !value)} aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}>{soundOn ? "♪" : "×♪"}</button>
          <button className="reset-button" onClick={resetGame}>↻ <span>New round</span></button>
        </div>
      </header>

      <section className="game-layout">
        <aside className="side-panel left-panel">
          <div className="panel-heading"><span className="stamp">01</span><div><p className="eyebrow">THE PLAYERS</p><h2>Choose your rider</h2></div></div>
          <div className={`player-card player-red ${turn === "maverick" ? "is-active" : ""}`}>
            <div className="player-avatar">M</div><div><strong>Maverick</strong><span>Red Rocket</span></div><span className="player-check">{positions.maverick}</span>
          </div>
          <div className={`player-card player-blue ${turn === "sundance" ? "is-active" : ""}`}>
            <div className="player-avatar">S</div><div><strong>Sundance</strong><span>Blue Comet</span></div><span className="player-check">{positions.sundance}</span>
          </div>
          <div className="legend"><p className="eyebrow">ROAD LEGEND</p><div><span className="legend-line ladder-line" />Ladder = shortcut</div><div><span className="legend-line snake-line" />Snake = setback</div></div>
        </aside>

        <section className="board-wrap">
          <div className="board-header"><span>ROUTE 66</span><span className="board-header-center">FIRST TO 100 WINS</span><span>EST. 1994</span></div>
          <div className="board" aria-label="Snake and ladder game board">
            <div className="road-lines" aria-hidden="true" />
            {numberRows.map((number) => {
              const isLadder = Boolean(ladders[number]);
              const isSnake = Boolean(snakes[number]);
              const isCurrent = lastMove === number;
              return <div className={`board-cell ${number % 2 === 0 ? "cell-sand" : "cell-cream"} ${isLadder ? "is-ladder" : ""} ${isSnake ? "is-snake" : ""} ${isCurrent ? "is-current" : ""}`} key={number}>
                <span className="cell-number">{number}</span>
                {isLadder && <span className="route-badge">↑</span>}
                {isSnake && <span className="route-badge">⌁</span>}
                {positions.maverick === number && <span className="car-token token-maverick"><Car color="red" /></span>}
                {positions.sundance === number && <span className="car-token token-sundance"><Car color="blue" /></span>}
              </div>;
            })}
            <div className="route route-ladder-one" aria-hidden="true" /><div className="route route-ladder-two" aria-hidden="true" /><div className="route route-snake-one" aria-hidden="true" /><div className="route route-snake-two" aria-hidden="true" />
          </div>
          <div className="board-footer"><span>NO SHORTCUTS. NO MERCY.</span><span>ROLL WITH IT, PARTNER.</span></div>
        </section>

        <aside className="side-panel right-panel">
          <div className="panel-heading"><span className="stamp">02</span><div><p className="eyebrow">YOUR TURN</p><h2>{winner ? "Showdown over" : "Roll the bones"}</h2></div></div>
          <div className="turn-card"><div className="turn-player"><span className={`mini-avatar avatar-${playerDetails[turn].color}`}>{playerDetails[turn].avatar}</span><span><strong>{winner ? playerDetails[winner].name : playerDetails[turn].name}</strong><small>{winner ? "Victory lap" : "At the wheel"}</small></span></div><div className="dice" aria-label={`Dice shows ${dice}`}><span className={`dice-face dice-${dice}`}>{Array.from({ length: dice }, (_, i) => <i key={i} />)}</span></div><p className="turn-message">{statusLabel}</p><button className="roll-button" onClick={rollDice} disabled={rolling || Boolean(winner)}>{rolling ? "Rolling..." : winner ? "Round won" : "Roll dice"}<span>SPACE ↵</span></button></div>
          <div className="score-row"><div><span>PLAYER 1</span><strong>{positions.maverick.toString().padStart(2, "0")}</strong></div><div className="score-divider">VS</div><div><span>PLAYER 2</span><strong>{positions.sundance.toString().padStart(2, "0")}</strong></div></div>
          <p className="tip"><span>★</span> Hit a ladder to leap ahead. But watch for snakes!</p>
        </aside>
      </section>
      <footer className="footer-note"><span>© 1994 SUNSET STRIP GAMES</span><span>MADE FOR DESKTOP &amp; ROAD TRIPS</span><span>v1.0.0</span></footer>
    </main>
  );
}
