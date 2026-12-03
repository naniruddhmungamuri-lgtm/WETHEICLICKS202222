import { sendJson, type ServerlessReq, type ServerlessRes } from '../_supabaseHelper';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  sendJson(res, 200, {
    success: true,
    converted: false,
    skipped: true,
    reason: 'ffmpeg_unavailable_on_serverless',
  });
}
