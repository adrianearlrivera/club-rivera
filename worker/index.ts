export { PokerRoom } from './room';

interface Env {
  POKER_ROOM: DurableObjectNamespace;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Create a new 4-letter room code
    if (url.pathname === '/api/room/create' && request.method === 'POST') {
      const code = generateRoomCode();
      return Response.json({ code });
    }

    // WebSocket connection to a room's Durable Object
    const wsMatch = url.pathname.match(/^\/api\/room\/([A-Za-z0-9]{4})\/ws$/);
    if (wsMatch) {
      const code = wsMatch[1].toUpperCase();
      const id = env.POKER_ROOM.idFromName(code);
      const stub = env.POKER_ROOM.get(id);
      const forwardUrl = new URL(request.url);
      forwardUrl.searchParams.set('code', code);
      return stub.fetch(new Request(forwardUrl.toString(), request));
    }

    return new Response('Not found', { status: 404 });
  }
};
