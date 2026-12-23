/** Drawings of the front of the cello, with one thing to look at picked out in blue. */
import type { CoachAdvice } from './coach';
import type { Turn } from './guidance';
import { STRING_IDS, STRINGS, type StringId } from './strings';

const WIDTHS: Record<StringId, number> = { C: 8, G: 6.5, D: 5, A: 3.5 };
const ROWS = { left: { upper: 142, lower: 226 }, right: { upper: 172, lower: 256 } };

export function picture(id: StringId, advice: CoachAdvice | null): string {
  if (advice?.kind === 'get-help' || advice?.kind === 'stuck') return stopSign();
  if (advice?.kind === 'turn' && advice.tool === 'peg') return pegs(id, advice.turn);
  return tailpiece(id, advice);
}

const svg = (label: string, body: string) =>
  `<svg viewBox="0 0 400 400" role="img" aria-label="${label}">${body}</svg>`;

function pegs(id: StringId, turn: Turn): string {
  const parts = STRING_IDS.map((name, i) => {
    const { side, row } = STRINGS[name].peg;
    const y = ROWS[side][row];
    const out = side === 'left' ? -1 : 1;
    const x = 200 + out * 100;
    const on = name === id ? ' on' : '';
    const nut = 182 + i * 12;
    return `
      <path class="string${on}" stroke-width="${WIDTHS[name] / 1.6}" d="M${nut} 400V318L${200 + out * 8} ${y}"/>
      <g class="peg${on}">
        <rect x="${out < 0 ? 122 : 188}" y="${y - 7}" width="90" height="14" rx="5"/>
        <ellipse cx="${x}" cy="${y}" rx="34" ry="25"/>
        <text class="name" x="${x}" y="${y + 10}">${name}</text>
      </g>
      ${on && rollArrow(200 + out * 164, y, turn)}`;
  });
  return svg(
    `The ${id} peg, ${STRINGS[id].peg.row} ${STRINGS[id].peg.side}, rolling ${turn === 'tighter' ? 'up' : 'down'}`,
    `<path class="wood" d="M168 330L160 110Q150 20 206 18Q258 20 252 66Q246 98 214 94Q190 88 196 66Q204 52 218 62L240 110L232 330Z"/>
     <path class="shade" d="M176 316L171 122H229L224 316Z"/>
     <path class="board" d="M170 322H230L236 400H164Z"/>
     ${parts.join('')}`,
  );
}

const rollArrow = (x: number, y: number, turn: Turn) =>
  `<g class="arrow ${turn === 'tighter' ? 'up' : 'down'}"><path d="M${x} ${y - 46}l28 38h-17v52h-22v-52h-17z" ${
    turn === 'looser' ? `transform="rotate(180 ${x} ${y})"` : ''
  }/></g>`;

function tailpiece(id: StringId, advice: CoachAdvice | null): string {
  const turning = advice?.kind === 'turn' ? advice.turn : null;
  const parts = STRING_IDS.map((name, i) => {
    const x = 74 + i * 84;
    const on = name === id ? ' on' : '';
    return `
      <path class="string${on}" stroke-width="${WIDTHS[name]}" d="M${152 + i * 32} 0L${x} 246"/>
      <g class="screw${on}">
        <circle cx="${x}" cy="270" r="${on ? 27 : 20}"/>
        <text class="name" x="${x}" y="280">${name}</text>
      </g>
      ${on && turning ? turnArrow(x, 270, turning) : ''}`;
  });
  const bow = `<g class="bow"><rect x="6" y="66" width="388" height="9" rx="4"/><rect x="6" y="84" width="388" height="5"/><rect x="330" y="66" width="40" height="23" rx="4"/></g>`;
  const badge = `<g class="badge"><circle class="disc" cx="200" cy="120" r="86"/><path d="M158 122l30 32 58-66"/></g>`;
  const label = turning
    ? `The little ${id} screw, turning ${turning === 'tighter' ? 'right' : 'left'}`
    : `The ${id} string${advice?.kind === 'in-tune' ? ', in tune' : ''}`;
  return svg(
    label,
    `<path class="board" d="M28 232Q200 206 372 232L290 400H110Z"/>
     ${parts.join('')}
     ${advice?.kind === 'in-tune' ? badge : turning ? '' : bow}`,
  );
}

/** A nearly closed circle around the screw, clockwise to tighten. */
function turnArrow(x: number, y: number, turn: Turn): string {
  const mirror = turn === 'looser' ? `transform="translate(${2 * x} 0) scale(-1 1)"` : '';
  return `<g ${mirror}><g class="arrow ${turn === 'tighter' ? 'right' : 'left'}" style="transform-origin:${x}px ${y}px">
    <path class="sweep edge" d="M${x - 36} ${y + 21}A42 42 0 1 1 ${x + 42} ${y}"/>
    <path class="head" d="M${x + 42} ${y + 24}l-17 -26h34z"/>
    <path class="sweep" d="M${x - 36} ${y + 21}A42 42 0 1 1 ${x + 42} ${y}"/></g></g>`;
}

const stopSign = () =>
  svg(
    'Stop',
    `<g class="stop"><path d="M137 48H263L352 137V263L263 352H137L48 263V137Z"/><text class="stop-word" x="200" y="232">STOP</text></g>`,
  );
