import { jazzAudio } from '../audio/jazz';
import type { Card, PrivatePlayerState, PublicTableState, ServerMessage } from '../shared/types';

interface ChipMeta {
  top: string;
  side: string;
  groove: string;
  stripe: string;
  label: string;
}

// Exact vibrant 3/4 cylindrical pixel poker chip palette matching the reference arc
const CHIP_META: Record<number, ChipMeta> = {
  1:   { top: '#d92626', side: '#8a1414', groove: '#520a0a', stripe: '#c99696', label: '1' },
  5:   { top: '#f58a07', side: '#a15508', groove: '#613104', stripe: '#d4b08a', label: '5' },
  10:  { top: '#f2d61d', side: '#998614', groove: '#5c500a', stripe: '#d6cc8d', label: '10' },
  20:  { top: '#2563eb', side: '#163175', groove: '#0b1a42', stripe: '#93b4f5', label: '20' },
  100: { top: '#22c55e', side: '#166e3a', groove: '#0b3d20', stripe: '#91d9ab', label: '100' },
  200: { top: '#7c3aed', side: '#421d85', groove: '#240e4d', stripe: '#b99af5', label: '200' },
  500: { top: '#e828d8', side: '#8c1882', groove: '#520b4c', stripe: '#e89ce2', label: '500' }
};

const AVATAR_SVGS = [
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#8f2438"/><rect x="2" y="1" width="4" height="1" fill="#ffd43b"/><rect x="1" y="2" width="6" height="4" fill="#f5cfa0"/><rect x="1" y="3" width="6" height="1" fill="#09090b"/><rect x="2" y="3" width="1" height="1" fill="#ffd43b"/><rect x="5" y="3" width="1" height="1" fill="#ffd43b"/><rect x="1" y="6" width="6" height="2" fill="#09090b"/></svg>`,
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#115935"/><rect x="1" y="1" width="1" height="2" fill="#f7a048"/><rect x="6" y="1" width="1" height="2" fill="#f7a048"/><rect x="3" y="1" width="2" height="1" fill="#ffd43b"/><rect x="1" y="2" width="6" height="5" fill="#f7a048"/><rect x="2" y="4" width="1" height="1" fill="#09090b"/><rect x="5" y="4" width="1" height="1" fill="#09090b"/><rect x="3" y="5" width="2" height="1" fill="#faf3df"/></svg>`,
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#5c2414"/><rect x="2" y="0" width="4" height="1" fill="#8f4228"/><rect x="1" y="1" width="6" height="1" fill="#d4a017"/><rect x="1" y="2" width="6" height="4" fill="#e8be8c"/><rect x="2" y="3" width="1" height="1" fill="#09090b"/><rect x="5" y="3" width="1" height="1" fill="#09090b"/><rect x="2" y="5" width="4" height="1" fill="#5c2414"/><rect x="1" y="6" width="6" height="2" fill="#9e1b24"/></svg>`,
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#1e4d36"/><rect x="1" y="1" width="2" height="2" fill="#51cf66"/><rect x="5" y="1" width="2" height="2" fill="#51cf66"/><rect x="1" y="2" width="1" height="1" fill="#09090b"/><rect x="6" y="2" width="1" height="1" fill="#09090b"/><rect x="1" y="3" width="6" height="4" fill="#2f9e44"/><rect x="2" y="5" width="4" height="1" fill="#09090b"/><rect x="2" y="6" width="4" height="2" fill="#b2f2bb"/></svg>`
];

/**
 * 3/4 Top-Down Cylindrical Pixel-Art Chip Stack SVG (exact match to reference!)
 */
function chipStackSvg(denom: number, count: number, widthPx = 42): string {
  const c = CHIP_META[denom] ?? CHIP_META[100];
  const n = Math.max(1, Math.min(count, 6));
  const step = 3;
  const totalH = 15 + (n - 1) * step + 3;
  let layers = '';

  // Draw stacked cylindrical discs from bottom to top
  for (let i = n - 1; i >= 0; i--) {
    const sy = 11 + i * step;
    layers += `
      <rect x="0" y="${sy}" width="16" height="3" fill="${c.side}"/>
      <rect x="1" y="${sy + 2}" width="14" height="2" fill="${c.side}"/>
      <rect x="3" y="${sy + 3}" width="10" height="1" fill="${c.side}"/>
      <rect x="5" y="${sy + 4}" width="6" height="1" fill="${c.groove}"/>
      <rect x="2" y="${sy}" width="2" height="3" fill="${c.stripe}"/>
      <rect x="7" y="${sy + 1}" width="2" height="3" fill="${c.stripe}"/>
      <rect x="12" y="${sy}" width="2" height="3" fill="${c.stripe}"/>
      <rect x="1" y="${sy + 2}" width="14" height="1" fill="${c.groove}"/>
    `;
  }

  // Top circular pixel chip face
  const topFace = `
    <rect x="4" y="0" width="8" height="14" fill="${c.top}"/>
    <rect x="2" y="1" width="12" height="12" fill="${c.top}"/>
    <rect x="1" y="2" width="14" height="10" fill="${c.top}"/>
    <rect x="0" y="4" width="16" height="6" fill="${c.top}"/>
    <!-- Alternating white rim dashes -->
    <rect x="7" y="0" width="2" height="2" fill="#ffffff"/>
    <rect x="7" y="12" width="2" height="2" fill="#ffffff"/>
    <rect x="0" y="6" width="2" height="2" fill="#ffffff"/>
    <rect x="14" y="6" width="2" height="2" fill="#ffffff"/>
    <rect x="2" y="2" width="2" height="2" fill="#ffffff"/>
    <rect x="12" y="2" width="2" height="2" fill="#ffffff"/>
    <rect x="2" y="10" width="2" height="2" fill="#ffffff"/>
    <rect x="12" y="10" width="2" height="2" fill="#ffffff"/>
    <!-- White inner circle -->
    <rect x="4" y="3" width="8" height="8" fill="#ffffff"/>
    <rect x="3" y="4" width="10" height="6" fill="#ffffff"/>
    <!-- Crisp black denomination number -->
    <text x="8" y="8.8" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-weight="900" font-size="${c.label.length >= 3 ? '4.4' : '5.6'}" fill="#09090b">${c.label}</text>
  `;

  const hPx = Math.round((totalH / 16) * widthPx);
  return `<svg width="${widthPx}" height="${hPx}" viewBox="0 0 16 ${totalH}" shape-rendering="crispEdges" style="display:block; filter:drop-shadow(0 2px 0 rgba(0,0,0,0.45));">${layers}${topFace}</svg>`;
}

function renderChipPile(amount: number, widthPx = 30): string {
  let rem = Math.max(0, amount);
  const towers: string[] = [];
  for (const d of [500, 200, 100, 20, 10, 5, 1]) {
    const n = Math.floor(rem / d);
    if (n > 0) {
      towers.push(chipStackSvg(d, n, widthPx));
      rem -= n * d;
      if (towers.length >= 4) break;
    }
  }
  if (towers.length === 0 && amount > 0) towers.push(chipStackSvg(10, 1, widthPx));
  return `<div style="display:flex; align-items:flex-end; gap:3px;">${towers.join('')}</div>`;
}

/**
 * Glossy Red Pixel Arcade Dome ALL-IN Button (matching reference top-right!)
 */
function renderAllInDomeButton(): string {
  return `
    <button id="btn-allin-dome" title="ALL-IN!" style="background:none; border:none; padding:0; cursor:pointer; transition:transform 50ms steps(2);" onmousedown="this.style.transform='translateY(2px)'" onmouseup="this.style.transform=''" onmouseleave="this.style.transform=''">
      <svg width="64" height="50" viewBox="0 0 24 19" shape-rendering="crispEdges" style="display:block; filter:drop-shadow(0 3px 0 rgba(0,0,0,0.55));">
        <!-- Metallic grey rim base -->
        <rect x="2" y="13" width="20" height="4" fill="#3a3d45"/>
        <rect x="4" y="16" width="16" height="2" fill="#23252b"/>
        <rect x="3" y="14" width="18" height="2" fill="#6e7380"/>
        <rect x="5" y="16" width="14" height="1" fill="#8b91a0"/>
        <!-- Dark red dome lower rim -->
        <rect x="2" y="9" width="20" height="5" fill="#990f18"/>
        <rect x="3" y="13" width="18" height="2" fill="#750910"/>
        <!-- Bright red dome body -->
        <rect x="3" y="4" width="18" height="8" fill="#e01e26"/>
        <rect x="5" y="2" width="14" height="11" fill="#e01e26"/>
        <rect x="7" y="1" width="10" height="12" fill="#e01e26"/>
        <!-- Glossy specular pixel highlight -->
        <rect x="7" y="2" width="6" height="1" fill="#ff6b6b"/>
        <rect x="5" y="3" width="3" height="1" fill="#ff6b6b"/>
        <rect x="4" y="4" width="2" height="2" fill="#ff8787"/>
        <!-- Bold white ALL-IN pixel text -->
        <text x="12" y="10.2" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-weight="900" font-size="4.6" fill="#ffffff" letter-spacing="0.2">ALL-IN</text>
      </svg>
    </button>
  `;
}

/**
 * Semicircle Arc of Tappable 3/4 Cylindrical Chip Stacks + Red ALL-IN Dome Button!
 */
function renderChipArcTray(): string {
  const denoms: { d: number; yOffset: number }[] = [
    { d: 10,  yOffset: 16 },
    { d: 20,  yOffset: 4 },
    { d: 100, yOffset: 0 },
    { d: 200, yOffset: 4 },
    { d: 500, yOffset: 16 }
  ];

  return `
    <div style="position:relative; padding:6px 4px 16px; background:radial-gradient(circle at 50% 85%, rgba(168,230,184,0.16) 0%, rgba(17,89,53,0) 68%);">
      <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:4px;">
        <div style="display:flex; align-items:flex-start; justify-content:space-around; flex:1; gap:2px;">
          ${denoms.map(({ d, yOffset }) => `
            <button data-chip="${d}" style="background:none; border:none; padding:0; margin-top:${yOffset}px; cursor:pointer; transition:transform 50ms steps(2);" onmousedown="this.style.transform='translateY(3px)'" onmouseup="this.style.transform=''" onmouseleave="this.style.transform=''">
              ${chipStackSvg(d, 4, 44)}
            </button>
          `).join('')}
        </div>
        <div style="margin-bottom:4px; shrink:0;">
          ${renderAllInDomeButton()}
        </div>
      </div>
    </div>
  `;
}

function renderCardHtml(card: Card | null, small = false): string {
  const w = small ? 42 : 76;
  const h = small ? 58 : 108;
  if (!card) {
    return `<div class="px-card-back" style="width:${w}px; height:${h}px;"></div>`;
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return `
    <div class="px-card ${isRed ? 'px-card-red' : ''}" style="width:${w}px; height:${h}px; padding:${small ? '4px' : '8px'};">
      <div style="width:100%; text-align:left; font-size:${small ? '12px' : '18px'}; line-height:1;">${card.rank}</div>
      <div style="font-size:${small ? '18px' : '34px'}; line-height:1;">${card.suit}</div>
    </div>
  `;
}

export function mountPhoneView(root: HTMLElement, roomCode: string): () => void {
  const code = roomCode.toUpperCase();
  const storageKey = `rivera_pid_${code}`;
  let playerId = sessionStorage.getItem(storageKey) || '';
  let joined = false;
  let nickname = sessionStorage.getItem('rivera_name') || '';
  let avatar = Number(sessionStorage.getItem('rivera_avatar') || 0);
  let cardsRevealed = false;
  let betChips: number[] = [];
  let table: PublicTableState | null = null;
  let you: PrivatePlayerState | null = null;
  let errorMsg = '';

  const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${wsProto}//${window.location.host}/api/room/${code}/ws?role=player`);

  ws.addEventListener('open', () => {
    if (playerId && nickname) {
      ws.send(JSON.stringify({ type: 'join_player', name: nickname, avatar, playerId }));
    }
    render();
  });

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data)) as ServerMessage;
    if (msg.type === 'joined') {
      playerId = msg.playerId;
      sessionStorage.setItem(storageKey, playerId);
      joined = true;
      errorMsg = '';
      render();
    } else if (msg.type === 'state') {
      const prevHand = table?.handNumber;
      table = msg.table;
      you = msg.you ?? null;
      if (prevHand !== table.handNumber) {
        cardsRevealed = false;
        betChips = [];
      }
      render();
    } else if (msg.type === 'error') {
      errorMsg = msg.message;
      render();
    }
  });

  function send(payload: object) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function render() {
    if (!joined) {
      root.innerHTML = `
        <div class="obsidian-bg" style="min-height:100dvh; display:flex; align-items:center; justify-content:center; padding:20px;">
          <div class="felt-bg" style="width:100%; max-width:380px; border:4px solid #d4a017; box-shadow:6px 6px 0 #09090b; padding:22px; display:flex; flex-direction:column; gap:18px;">
            <div style="text-align:center;">
              <div style="font-size:11px; color:#ffd43b; font-weight:700;">★ CLUB RIVERA • ROOM ${code} ★</div>
              <h1 style="margin:4px 0 0; font-size:22px; color:#faf3df;">PULL UP A CHAIR</h1>
            </div>

            ${errorMsg ? `<div style="padding:8px; background:#5c161c; border:2px solid #ff6b6b; font-size:12px; font-weight:700;">${errorMsg}</div>` : ''}

            <div>
              <div style="font-size:12px; color:#f5d78e; font-weight:700; margin-bottom:6px;">YOUR NAME</div>
              <input id="name-input" class="pixel-input" maxlength="12" placeholder="HIGH ROLLER" value="${nickname}" />
            </div>

            <div>
              <div style="font-size:12px; color:#f5d78e; font-weight:700; margin-bottom:6px;">PICK AVATAR</div>
              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
                ${AVATAR_SVGS.map((svg, idx) => `
                  <button data-av="${idx}" style="padding:10px; background:${avatar === idx ? '#5c2414' : '#121010'}; border:3px solid ${avatar === idx ? '#ffd43b' : '#09090b'}; cursor:pointer; display:flex; justify-content:center;">
                    ${svg}
                  </button>
                `).join('')}
              </div>
            </div>

            <button id="sit-btn" class="arcade-btn" style="padding:14px; background:#ffd43b; color:#09090b; font-size:14px;">
              ★ SIT AT TABLE ★
            </button>
          </div>
        </div>
      `;

      const nameInput = root.querySelector<HTMLInputElement>('#name-input')!;
      nameInput.addEventListener('input', () => { nickname = nameInput.value; });
      root.querySelectorAll<HTMLButtonElement>('[data-av]').forEach(btn => {
        btn.addEventListener('click', () => {
          avatar = Number(btn.dataset.av);
          render();
        });
      });
      root.querySelector('#sit-btn')!.addEventListener('click', () => {
        nickname = (nameInput.value.trim() || 'PLAYER').toUpperCase();
        sessionStorage.setItem('rivera_name', nickname);
        sessionStorage.setItem('rivera_avatar', String(avatar));
        send({ type: 'join_player', name: nickname, avatar, playerId: playerId || undefined });
      });
      return;
    }

    const me = table?.players.find(p => p.id === playerId);
    const isMyTurn = table?.activePlayerId === playerId;
    const toCall = me && table ? Math.max(0, table.currentBet - me.currentBet) : 0;
    const betTotal = betChips.reduce((a, b) => a + b, 0);

    root.innerHTML = `
      <div class="felt-bg" style="min-height:100dvh; max-width:440px; margin:0 auto; border-left:4px solid #d4a017; border-right:4px solid #d4a017; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
        <!-- Top Bar -->
        <div style="display:flex; align-items:center; justify-content:space-between; padding-bottom:8px; border-bottom:2px solid #0b3b22; font-size:12px; font-weight:800;">
          <span style="color:#ffd43b;">♠ ${me?.name ?? nickname}</span>
          <span style="padding:2px 8px; background:#09090b; border:2px solid #d4a017; color:#ffd43b;">${code}</span>
        </div>

        <!-- Physical Chip Stacks Header -->
        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:8px; padding:10px 12px; background:#0b3b22; border:3px solid #d4a017;">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:11px; font-weight:800; color:#a8e6b8;">YOUR CHIPS ($${Math.max(0, (me?.chips ?? 0) - betTotal)})</span>
            ${renderChipPile(Math.max(0, (me?.chips ?? 0) - betTotal), 28)}
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:11px; font-weight:800; color:#ffd43b;">IN BET ($${betTotal})</span>
              ${betTotal > 0 ? `<button id="clear-bet" style="padding:1px 6px; background:#c92a2a; color:#faf3df; border:2px solid #09090b; font-weight:800; cursor:pointer;">✕</button>` : ''}
            </div>
            ${betTotal > 0 ? renderChipPile(betTotal, 28) : `<span style="font-size:11px; color:#a8e6b8;">POT $${table?.pot ?? 0}</span>`}
          </div>
        </div>

        ${table?.phase === 'lobby' ? `
          <div style="margin:auto 0; text-align:center; display:flex; flex-direction:column; align-items:center; gap:14px;">
            <div class="brass-box" style="padding:14px;">${AVATAR_SVGS[avatar % 4]}</div>
            <div style="font-size:16px; font-weight:800; color:#ffd43b;">SEATED AT THE TABLE</div>
            <div style="font-size:12px; color:#faf3df;">${table.players.length} / 8 PLAYERS CONNECTED ON TV</div>
            ${me?.isVip ? `
              <button id="vip-start" class="arcade-btn" style="width:100%; padding:14px; background:#ffd43b; color:#09090b; font-size:14px;" ${table.players.length < 2 ? 'disabled' : ''}>
                ▶ DEAL FIRST HAND (${table.players.length < 2 ? 'NEED 2+' : 'VIP'})
              </button>
            ` : `<div style="font-size:12px; color:#a8e6b8;">WAITING FOR HOST TO DEAL...</div>`}
          </div>
        ` : table?.phase === 'showdown' ? `
          <div style="margin:auto 0; display:flex; flex-direction:column; gap:12px; text-align:center;">
            <div class="brass-box" style="padding:16px; display:flex; flex-direction:column; align-items:center; gap:8px;">
              <div style="font-size:12px; font-weight:800; color:${me?.isWinner ? '#51cf66' : '#f5d78e'};">
                ${me?.isWinner ? '★ YOU SCOOPED THE POT! ★' : 'SHOWDOWN COMPLETE'}
              </div>
              ${renderChipPile(me?.chips ?? 0, 34)}
              <div style="font-size:15px; font-weight:800; color:#ffd43b;">
                ${table.showdown?.winners.map(w => `${w.name} WON $${w.amount} (${w.handName})`).join(' • ') ?? ''}
              </div>
            </div>

            ${me?.folded ? `
              <button id="show-bluff" class="arcade-btn" style="padding:11px; background:#ffd43b; color:#09090b; font-size:12px;">
                👁 SHOW MY BLUFF ON TV
              </button>
            ` : ''}

            ${(me?.chips ?? 0) === 0 ? `
              <button id="rebuy-btn" class="arcade-btn" style="padding:12px; background:#51cf66; color:#09090b; font-size:13px;">
                🪙 REBUY $1,000 CHIPS
              </button>
            ` : ''}

            <div>
              <div style="font-size:11px; color:#a8e6b8; font-weight:800; margin-bottom:6px;">THROW EMOTE TO TV</div>
              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
                ${['🔥', '💀', '🧢', '💸'].map(e => `
                  <button data-emote="${e}" class="arcade-btn" style="padding:10px; background:#141212; font-size:20px;">${e}</button>
                `).join('')}
              </div>
            </div>

            ${me?.isVip ? `
              <button id="vip-next" class="arcade-btn" style="padding:14px; background:#ffd43b; color:#09090b; font-size:14px;">
                ▶ DEAL NEXT HAND
              </button>
            ` : ''}
          </div>
        ` : `
          <!-- Active Hand: Mini Board + Tap-to-Peek Hole Cards -->
          ${(table?.communityCards.length ?? 0) > 0 ? `
            <div style="display:flex; justify-content:center; gap:5px; padding:6px; background:#0b3b22; border:2px solid #09090b;">
              ${[0, 1, 2, 3, 4].map(i => renderCardHtml(table?.communityCards[i] ?? null, true)).join('')}
            </div>
          ` : ''}

          <div id="peek-zone" style="cursor:pointer; padding:12px; background:#0d472a; border:3px solid ${cardsRevealed ? '#ffd43b' : '#09090b'}; box-shadow:3px 3px 0 #09090b; display:flex; flex-direction:column; align-items:center; gap:8px;">
            <div style="display:flex; justify-content:center; gap:14px;">
              ${cardsRevealed && you?.holeCards.length === 2
                ? renderCardHtml(you.holeCards[0]) + renderCardHtml(you.holeCards[1])
                : renderCardHtml(null) + renderCardHtml(null)
              }
            </div>
            <span style="padding:3px 10px; background:#09090b; font-size:11px; font-weight:800; color:${cardsRevealed ? '#ffd43b' : '#faf3df'};">
              ${cardsRevealed ? '▼ TAP TO HIDE CARDS' : '▲ TAP TO PEEK CARDS'}
            </span>
            ${cardsRevealed && you?.handHint ? `<span style="font-size:11px; color:#51cf66; font-weight:800;">HAND: ${you.handHint.toUpperCase()}</span>` : ''}
          </div>

          <!-- Betting Dock with Semicircle Cylindrical Chip Arc + Red Dome ALL-IN -->
          ${isMyTurn ? `
            <div style="display:flex; flex-direction:column; gap:8px; padding-top:4px; border-top:2px solid #0b3b22;">
              ${renderChipArcTray()}
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
                <button id="btn-fold" class="arcade-btn" style="padding:12px 6px; background:#c92a2a; color:#faf3df; font-size:12px;">FOLD</button>
                <button id="btn-call" class="arcade-btn" style="padding:12px 6px; background:#faf3df; color:#09090b; font-size:12px;">
                  ${toCall === 0 ? 'CHECK' : `CALL $${Math.min(toCall, me?.chips ?? 0)}`}
                </button>
                <button id="btn-raise" class="arcade-btn" style="padding:12px 6px; background:#ffd43b; color:#09090b; font-size:12px;" ${betTotal === 0 ? 'disabled' : ''}>
                  ${betTotal > 0 ? `BET $${betTotal}` : 'TAP CHIPS'}
                </button>
              </div>
            </div>
          ` : `
            <div class="brass-box" style="padding:12px; text-align:center; font-size:12px; color:#f5d78e; font-weight:700;">
              ${me?.folded ? 'YOU FOLDED THIS HAND' : me?.allIn ? 'YOU ARE ALL-IN! GOOD LUCK!' : 'WAITING FOR OTHER PLAYERS...'}
            </div>
          `}
        `}

        <div style="text-align:center; font-size:10px; color:#a8e6b8; padding-top:4px; border-top:2px solid #0b3b22;">
          RIVERA STUDIO • KEEP YOUR CARDS HIDDEN
        </div>
      </div>
    `;

    root.querySelector('#clear-bet')?.addEventListener('click', () => {
      betChips = [];
      render();
    });
    root.querySelector('#vip-start')?.addEventListener('click', () => send({ type: 'start_game' }));
    root.querySelector('#vip-next')?.addEventListener('click', () => send({ type: 'next_hand' }));
    root.querySelector('#show-bluff')?.addEventListener('click', () => send({ type: 'show_cards' }));
    root.querySelector('#rebuy-btn')?.addEventListener('click', () => send({ type: 'rebuy' }));
    root.querySelector('#peek-zone')?.addEventListener('click', () => {
      cardsRevealed = !cardsRevealed;
      jazzAudio.playSfx('card');
      render();
    });

    root.querySelectorAll<HTMLButtonElement>('[data-emote]').forEach(btn => {
      btn.addEventListener('click', () => send({ type: 'emote', emoji: btn.dataset.emote! }));
    });

    root.querySelectorAll<HTMLButtonElement>('[data-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.chip);
        const maxChips = me?.chips ?? 0;
        const curr = betChips.reduce((a, b) => a + b, 0);
        if (curr + d <= maxChips) {
          betChips.push(d);
          jazzAudio.playSfx('chips');
          render();
        }
      });
    });

    root.querySelector('#btn-allin-dome')?.addEventListener('click', () => {
      betChips = [];
      jazzAudio.playSfx('tension');
      send({ type: 'action', action: 'allin' });
    });

    root.querySelector('#btn-fold')?.addEventListener('click', () => {
      betChips = [];
      send({ type: 'action', action: 'fold' });
    });
    root.querySelector('#btn-call')?.addEventListener('click', () => {
      betChips = [];
      send({ type: 'action', action: toCall === 0 ? 'check' : 'call' });
    });
    root.querySelector('#btn-raise')?.addEventListener('click', () => {
      if (betTotal > 0) {
        send({ type: 'action', action: 'raise', amount: betTotal });
        betChips = [];
      }
    });
  }

  render();
  return () => ws.close();
}
