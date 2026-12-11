// Set NEXT_PUBLIC_DISCORD_URL in Vercel to your invite link (https://discord.gg/xxxx).
// Without it, the Discord button and the popup stay hidden.
const raw = (process.env.NEXT_PUBLIC_DISCORD_URL || '').trim();
export const DISCORD_URL = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(raw) ? raw : '';
