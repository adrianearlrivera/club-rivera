import { jazzAudio } from '../audio/jazz';
import type { Card, PrivatePlayerState, PublicTableState, ServerMessage } from '../shared/types';

const CHIP_META: Record<number, { fill: string; rim: string; shade: string; stripe: string }> = {
  10:  { fill: '#c92a2a', rim: '#ff8787', shade: '#8c1818', stripe: '#faf3df' },
  25:  { fill: '#1971c2', rim: '#74c0fc', shade: '#0f4c8a', stripe: '#faf3df' },
  100: { fill: '#26262a', rim: '#6b6b73', shade: '#121216', stripe: '#ffd43b' },
  500: { fill: '#d99b00', rim: '#ffe066', shade: '#996500', stripe: '#140504' }
};

const AVATAR_SVGS = [
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#8f2438"/><rect x="2" y="1" width="4" height="1" fill="#ffd43b"/><rect x="1" y="2" width="6" height="4" fill="#f5cfa0"/><rect x="1" y="3" width="6" height="1" fill="#09090b"/><rect x="2" y="3" width="1" height="1" fill="#ffd43b"/><rect x="5" y="3" width="1" height="1" fill="#ffd43b"/><rect x="1" y="6" width="6" height="2" fill="#09090b"/></svg>`,
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#115935"/><rect x="1" y="1" width="1" height="2" fill="#f7a048"/><rect x="6" y="1" width="1" height="2" fill="#f7a048"/><rect x="3" y="1" width="2" height="1" fill="#ffd43b"/><rect x="1" y="2" width="6" height="5" fill="#f7a048"/><rect x="2" y="4" width="1" height="1" fill="#09090b"/><rect x="5" y="4" width="1" height="1" fill="#09090b"/><rect x="3" y="5" width="2" height="1" fill="#faf3df"/></svg>`,
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#5c2414"/><rect x="2" y="0" width="4" height="1" fill="#8f4228"/><rect x="1" y="1" width="6" height="1" fill="#d4a017"/><rect x="1" y="2" width="6" height="4" fill="#e8be8c"/><rect x="2" y="3" width="1" height="1" fill="#09090b"/><rect x="5" y="3" width="1" height="1" fill="#09090b"/><rect x="2" y="5" width="4" height="1" fill="#5c2414"/><rect x="1" y="6" width="6" height="2" fill="#9e1b24"/></svg>`,
  `<svg width="32" height="32" viewBox="0 0 8 8"><rect width="8" height="8" fill="#1e4d36"/><rect x="1" y="1" width="2" height="2" fill="#51cf66"/><rect x="5" y="1" width="2" height="2" fill="#51cf66"/><rect x="1" y="2" width="1" height="1" fill="#09090b"/><rect x="6" y="2" width="1" height="1" fill="#09090b"/><rect x="1" y="3" width="6" height="4" fill="#2f9e44"/><rect x="2" y="5" width="4" height="1" fill="#09090b"/><rect x="2" y="6" width="4" height="2" fill="#b2f2bb"/></svg>`
];

function renderPixelChipBrick(sx: number, y: number, c: { fill: string; rim: string; shade: string; stripe: string }, isTop: boolean): string {
  return `
    <rect x="${sx + 1}" y="${y}" width="14" height="1" fill="#09090b"/>
    <rect x="${sx + 1}" y="${y + 5}" width="14" height="1" fill="#09090b"/>
    <rect x="${sx}" y="${y + 1}" width="1" height="4" fill="#09090b"/>
    <rect x="${sx + 15}" y="${y + 1}" width="1" height="4" fill="#09090b"/>
    <rect x="${sx + 1}" y="${y + 1}" width="14" height="1" fill="${c.rim}"/>
    <rect x="${sx + 1}" y="${y + 2}" width="14" height="2" fill="${c.fill}"/>
    <rect x="${sx + 1}" y="${y + 4}" width="14" height="1" fill="${c.shade}"/>
    <rect x="${sx + 2}" y="${y + 1}" width="2" height="3" fill="${c.stripe}"/>
    <rect x="${sx + 7}" y="${y + 1}" width="2" height="3" fill="${c.stripe}"/>
    <rect x="${sx + 12}" y="${y + 1}" width="2" height="3" fill="${c.stripe}"/>
    ${isTop ? `<rect x="${sx + 4}" y="${y + 1}" width="2" height="1" fill="#ffffff" opacity="0.55"/>` : ''}
  `;
}

function chipStackSvg(denom: number, count: number): string {
  const c = CHIP_META[denom] ?? CHIP_META[100];
  const n = Math.max(1, Math.min(count, 6));
  const baseBottomY = (n - 1) * 5;
  const h = baseBottomY + 8;
  let bricks = `
    <rect x="1" y="${baseBottomY + 5}" width="14" height="2" fill="#09090b" opacity="0.45"/>
    <rect x="3" y="${baseBottomY + 6}" width="10" height="1" fill="#09090b" opacity="0.3"/>
  `;
  for (let i = 0; i < n; i++) {
    const y = (n - 1 - i) * 5;
    const sx = i % 2;
    bricks += renderPixelChipBrick(sx, y, c, i === n - 1);
  }
  const wPx = 32;
  const hPx = Math.round((h / 17) * wPx);
  return `<svg width="${wPx}" height="${hPx}" viewBox="0 0 17 ${h}" shape-rendering="crispEdges">${bricks}</svg>`;
}

function renderChipPile(amount: number): string {
  let rem = Math.max(0, amount);
  const towers: string[] = [];
  for (const d of [500, 100, 25, 10]) {
    const n = Math.floor(rem / d);
    if (n > 0) {
      towers.push(chipStackSvg(d, n));
      rem -= n * d;
    }
  }
  if (towers.length === 0 && amount > 0) towers.push(chipStackSvg(10, 1));
  return `<div style="display:flex; align-items:flex-end; gap:3px;">${towers.join('')}</div>`;
}

function renderChipTapButton(denom: number): string {
  const c = CHIP_META[denom] ?? CHIP_META[100];
  const miniStack = `
    <rect x="1" y="11" width="14" height="2" fill="#09090b" opacity="0.5"/>
    <rect x="3" y="12" width="10" height="1" fill="#09090b" opacity="0.35"/>
    ${renderPixelChipBrick(0, 6, c, false)}
    ${renderPixelChipBrick(1, 1, c, true)}
  `;
  return `
    <button data-chip="${denom}" style="background:none; border:none; padding:2px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:4px;">
      <svg width="54" height="42" viewBox="0 0 17 14" shape-rendering="crispEdges" style="filter:drop-shadow(2px 3px 0 #09090b);">
        ${miniStack}
      </svg>
      <span style="font-size:11px; font-weight:900; color:#ffd43b; background:#09090b; border:2px solid ${c.rim}; padding:1px 6px; box-shadow:2px 2px 0 #09090b;">+$${denom}</span>
    </button>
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
            ${renderChipPile(Math.max(0, (me?.chips ?? 0) - betTotal))}
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:11px; font-weight:800; color:#ffd43b;">IN BET ($${betTotal})</span>
              ${betTotal > 0 ? `<button id="clear-bet" style="padding:1px 6px; background:#c92a2a; color:#faf3df; border:2px solid #09090b; font-weight:800; cursor:pointer;">✕</button>` : ''}
            </div>
            ${betTotal > 0 ? renderChipPile(betTotal) : `<span style="font-size:11px; color:#a8e6b8;">POT $${table?.pot ?? 0}</span>`}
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
              ${renderChipPile(me?.chips ?? 0)}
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

          <div id="peek-zone" style="cursor:pointer; padding:14px; background:#0d472a; border:3px solid ${cardsRevealed ? '#ffd43b' : '#09090b'}; box-shadow:3px 3px 0 #09090b; display:flex; flex-direction:column; align-items:center; gap:8px;">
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

          <!-- Betting Dock -->
          ${isMyTurn ? `
            <div style="display:flex; flex-direction:column; gap:10px; padding-top:8px; border-top:2px solid #0b3b22;">
              <div style="display:flex; justify-content:space-around;">
                ${[10, 25, 100, 500].map(d => renderChipTapButton(d)).join('')}
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
                <button id="btn-fold" class="arcade-btn" style="padding:12px 6px; background:#c92a2a; color:#faf3df; font-size:12px;">FOLD</button>
                <button id="btn-call" class="arcade-btn" style="padding:12px 6px; background:#faf3df; color:#09090b; font-size:12px;">
                  ${toCall === 0 ? 'CHECK' : `CALL $${Math.min(toCall, me?.chips ?? 0)}`}
                </button>
                <button id="btn-raise" class="arcade-btn" style="padding:12px 6px; background:#ffd43b; color:#09090b; font-size:12px;">
                  ${betTotal > 0 ? `BET $${betTotal}` : 'ALL-IN'}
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

    // Wire events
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
      } else {
        send({ type: 'action', action: 'allin' });
      }
      betChips = [];
    });
  }

  render();
  return () => ws.close();
}
