export const BASE_URL = 'https://forum.0x00sec.org';

export const CATEGORIES: Record<number, { name: string; slug: string }> = {
    4: { name: 'General', slug: 'general' },
    5: { name: 'Spotlight Discussion', slug: 'spotlight-discussion' },
    6: { name: 'Defensive Security', slug: 'defensive' },
    7: { name: 'Offensive Security', slug: 'offensive' },
    8: { name: 'Web Security', slug: 'web' },
    9: { name: 'Programming', slug: 'programming' },
    10: { name: 'Malware', slug: 'malware' },
};

export const USER_AGENT =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
