import { AccessToken } from 'livekit-server-sdk';

if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET || !process.env.LIVEKIT_URL) {
  throw new Error('LiveKit credentials are missing in environment variables');
}

export const liveKitConfig = {
  apiKey: process.env.LIVEKIT_API_KEY,
  apiSecret: process.env.LIVEKIT_API_SECRET,
  url: process.env.LIVEKIT_URL,
};

export { AccessToken };
export default liveKitConfig;