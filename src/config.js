export const BOT_USERNAME = 'TilkiSniperBOT';
export const TOKEN_TTL_MS = 10 * 60 * 1000;
export const telegramLink = (token) => `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(token)}`;
