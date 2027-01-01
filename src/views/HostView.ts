import QRCode from 'qrcode';
import { jazzAudio } from '../audio/jazz';
import { HostStage } from '../pixi/HostStage';
import type { PublicTableState, ServerMessage } from '../shared/types';

export function mountHostView(root: HTMLElement, roomCode: string): () => void {
  const code = roomCode.toUpperCase();
  const joinUrl = `${window.location.origin}/play/${code}`;

  root.innerHTML = `
    <div style="position:relative; width:100vw; height:100dvh; overflow:hidden; background:#111113;">
      <!-- Full-bleed PixiJS 64-bit Casino Canvas -->
      <div id="pixi-root" style="position:absolute; inset:0;"></div>

      <!-- Top Arcade HUD Bar -->
      <div style="position:absolute; top:18px; left:22px; right:22px; display:flex; align-items:flex-start; justify-content:space-between; pointer-events:none; gap:12px;">
        <div class="brass-box" style="padding:8px 14px; pointer-events:auto;">
          <div style="font-size:11px; color:#d4a017; font-weight:700;">★ RIVERA STUDIO ★</div>
          <div style="font-size:18px; font-weight:800; color:#faf3df;">CLUB RIVERA</div>
          <div id="host-phase" style="font-size:11px; color:#51cf66; font-weight:700;">CONNECTING...</div>
        </div>

        <div style="display:flex; align-items:flex-start; gap:10px; pointer-events:auto;">
          <button id="music-btn" class="arcade-btn" style="padding:10px 14px; background:#1c1814; color:#ffd43b; font-size:12px;">
            ♪ JAZZ: OFF
          </button>
          <button id="deal-btn" class="arcade-btn" style="padding:10px 16px; background:#ffd43b; color:#09090b; font-size:12px; display:none;">
            ▶ DEAL CARDS
          </button>
          <div class="brass-box" style="padding:6px 14px; text-align:center;">
            <div style="font-size:10px; color:#d4c3a3;">ROOM CODE</div>
            <div style="font-size:22px; font-weight:800; color:#ffd43b; letter-spacing:0.15em;">${code}</div>
          </div>
          <div id="qr-wrap" class="brass-box" style="padding:6px; background:#faf3df; display:flex; flex-direction:column; align-items:center;">
            <canvas id="qr-canvas" width="76" height="76"></canvas>
            <div style="font-size:9px; color:#09090b; font-weight:800; margin-top:2px;">SCAN TO JOIN</div>
          </div>
        </div>
      </div>

      <!-- Bottom Join URL Strip (shown in Lobby) -->
      <div id="lobby-footer" style="position:absolute; bottom:20px; left:50%; transform:translateX(-50%); pointer-events:auto;">
        <div class="brass-box" style="padding:8px 16px; display:flex; align-items:center; gap:12px; font-size:12px;">
          <span>JOIN ON PHONE: <strong style="color:#51cf66;">${joinUrl}</strong></span>
          <button id="copy-btn" class="arcade-btn" style="padding:5px 10px; background:#2b2620; color:#ffd43b; font-size:11px;">COPY</button>
        </div>
      </div>
    </div>
  `;

  const pixiRoot = root.querySelector<HTMLElement>('#pixi-root')!;
  const phaseEl = root.querySelector<HTMLElement>('#host-phase')!;
  const musicBtn = root.querySelector<HTMLButtonElement>('#music-btn')!;
  const dealBtn = root.querySelector<HTMLButtonElement>('#deal-btn')!;
  const qrWrap = root.querySelector<HTMLElement>('#qr-wrap')!;
  const lobbyFooter = root.querySelector<HTMLElement>('#lobby-footer')!;
  const copyBtn = root.querySelector<HTMLButtonElement>('#copy-btn')!;
  const qrCanvas = root.querySelector<HTMLCanvasElement>('#qr-canvas')!;

  void QRCode.toCanvas(qrCanvas, joinUrl, {
    width: 76,
    margin: 1,
    color: { dark: '#09090b', light: '#faf3df' }
  });

  const stage = new HostStage();
  void stage.mount(pixiRoot);

  const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${wsProto}//${window.location.host}/api/room/${code}/ws?role=host`);

  ws.addEventListener('open', () => {
    ws.send(JSON.stringify({ type: 'join_host' }));
    phaseEl.textContent = 'LOBBY • WAITING FOR PLAYERS';
  });

  let currentTable: PublicTableState | null = null;

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data)) as ServerMessage;
    if (msg.type === 'state') {
      currentTable = msg.table;
      stage.renderState(msg.table);

      const t = msg.table;
      phaseEl.textContent = t.phase === 'lobby'
        ? `LOBBY • ${t.players.length}/8 SEATED`
        : `HAND #${t.handNumber} • ${t.phase.toUpperCase()}`;

      const canDeal = (t.phase === 'lobby' || t.phase === 'showdown') && t.players.filter(p => p.chips > 0).length >= 2;
      dealBtn.style.display = canDeal ? 'inline-block' : 'none';
      dealBtn.textContent = t.phase === 'showdown' ? '▶ NEXT HAND' : '▶ DEAL CARDS';

      const inLobby = t.phase === 'lobby';
      qrWrap.style.display = inLobby ? 'flex' : 'none';
      lobbyFooter.style.display = inLobby ? 'block' : 'none';
    } else if (msg.type === 'emote') {
      stage.spawnEmote(msg.name, msg.emoji);
    } else if (msg.type === 'sfx') {
      jazzAudio.playSfx(msg.sound);
    }
  });

  musicBtn.addEventListener('click', () => {
    const on = jazzAudio.toggleMusic();
    musicBtn.textContent = on ? '♪ JAZZ: ON' : '♪ JAZZ: OFF';
    musicBtn.style.background = on ? '#115935' : '#1c1814';
  });

  dealBtn.addEventListener('click', () => {
    if (!currentTable) return;
    ws.send(JSON.stringify({ type: currentTable.phase === 'showdown' ? 'next_hand' : 'start_game' }));
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      copyBtn.textContent = 'COPIED!';
      setTimeout(() => { copyBtn.textContent = 'COPY'; }, 1500);
    } catch {
      copyBtn.textContent = code;
    }
  });

  return () => {
    ws.close();
    jazzAudio.stop();
    stage.destroy();
  };
}
