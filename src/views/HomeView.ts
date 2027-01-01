export function mountHomeView(root: HTMLElement, navigate: (path: string) => void): () => void {
  root.innerHTML = `
    <div class="obsidian-bg" style="min-height:100dvh; display:flex; align-items:center; justify-content:center; padding:24px;">
      <div class="brass-box" style="width:100%; max-width:440px; padding:28px; display:flex; flex-direction:column; gap:20px; text-align:center;">
        <div>
          <div style="font-size:12px; color:#d4a017; font-weight:800; letter-spacing:0.14em;">★ RIVERA STUDIO PRESENTS ★</div>
          <h1 style="margin:6px 0 4px; font-size:32px; color:#ffd43b; letter-spacing:0.08em;">CLUB RIVERA</h1>
          <div style="font-size:12px; color:#d4c3a3;">DUAL-SCREEN 64-BIT TEXAS HOLD'EM</div>
        </div>

        <button id="host-btn" class="arcade-btn" style="padding:16px; background:#ffd43b; color:#09090b; font-size:15px;">
          📺 HOST TABLE ON TV / LAPTOP
        </button>

        <div style="display:flex; align-items:center; gap:10px; color:#6b6b73; font-size:11px; font-weight:700;">
          <div style="flex:1; height:2px; background:#2b2620;"></div>
          <span>OR JOIN ON YOUR PHONE</span>
          <div style="flex:1; height:2px; background:#2b2620;"></div>
        </div>

        <div style="display:flex; gap:10px;">
          <input id="code-input" class="pixel-input" maxlength="4" placeholder="RVR4" style="text-align:center; text-transform:uppercase; letter-spacing:0.25em; font-size:20px;" />
          <button id="join-btn" class="arcade-btn" style="padding:0 22px; background:#115935; color:#faf3df; font-size:14px; white-space:nowrap;">
            JOIN →
          </button>
        </div>

        <div style="font-size:11px; color:#8d8478; line-height:1.5;">
          Open <strong>HOST</strong> on a shared screen, then scan the QR code or enter the 4-letter room code on each player's phone.
        </div>
      </div>
    </div>
  `;

  const hostBtn = root.querySelector<HTMLButtonElement>('#host-btn')!;
  const codeInput = root.querySelector<HTMLInputElement>('#code-input')!;
  const joinBtn = root.querySelector<HTMLButtonElement>('#join-btn')!;

  hostBtn.addEventListener('click', async () => {
    hostBtn.disabled = true;
    hostBtn.textContent = 'DEALING TABLE...';
    try {
      const res = await fetch('/api/room/create', { method: 'POST' });
      const data = (await res.json()) as { code: string };
      navigate(`/host/${data.code}`);
    } catch {
      hostBtn.disabled = false;
      hostBtn.textContent = '📺 HOST TABLE ON TV / LAPTOP';
    }
  });

  const submitJoin = () => {
    const code = codeInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length === 4) {
      navigate(`/play/${code}`);
    } else {
      codeInput.focus();
    }
  };

  joinBtn.addEventListener('click', submitJoin);
  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitJoin();
  });

  return () => {};
}
