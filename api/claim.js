// Выдача награды за день в адвент-календаре (30 дней).
// Защита от повторного получения — через список уже полученных дней в Redis.

async function upstashPipeline(commands) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return commands.map(() => null);
  try {
    const r = await fetch(url + '/pipeline', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands)
    });
    const data = await r.json();
    return data.map(d => d.result);
  } catch (e) { return commands.map(() => null); }
}

// bonus — прибавка к дневному лимиту запросов (объединяет "текстовые" и "картиночные" награды
// в единый пул, так как в этой архитектуре рисунок — часть того же запроса к ИИ, не отдельный ресурс)
const REWARDS = {
  1: { desc: '+10 бесплатных запросов', bonus: 10 },
  2: { desc: '+15 бесплатных запросов', bonus: 15 },
  3: { desc: '+20 бесплатных запросов', bonus: 20 },
  4: { desc: '+25 бесплатных запросов', bonus: 25 },
  5: { desc: '+1 генерация картинки', bonus: 5 },
  6: { desc: '+2 генерации картинок + 10 запросов', bonus: 20 },
  7: { desc: '+3 генерации картинок + 5 запросов', bonus: 20 },
  8: { desc: '+5 генераций картинок + 5 запросов', bonus: 30 },
  9: { desc: '+10 генераций картинок + 10 запросов', bonus: 60 },
  10: { desc: '+20 генераций картинок + 15 запросов', bonus: 115 },
  11: { desc: '+5 озвучек текста', bonus: 15 },
  12: { desc: '+30 бесплатных запросов', bonus: 30 },
  13: { desc: '+35 бесплатных запросов', bonus: 35 },
  14: { desc: '+40 бесплатных запросов', bonus: 40 },
  15: { desc: '+50 бесплатных запросов (половина пути!)', bonus: 50 },
  16: { desc: '+35 бесплатных запросов', bonus: 35 },
  17: { desc: '+40 бесплатных запросов', bonus: 40 },
  18: { desc: '+45 бесплатных запросов', bonus: 45 },
  19: { desc: '+50 бесплатных запросов', bonus: 50 },
  20: { desc: '+10 озвучек текста', bonus: 20 },
  21: { desc: '+55 бесплатных запросов', bonus: 55 },
  22: { desc: '+55 бесплатных запросов', bonus: 55 },
  23: { desc: '+60 бесплатных запросов', bonus: 60 },
  24: { desc: '+65 бесплатных запросов', bonus: 65 },
  25: { desc: '+70 бесплатных запросов (праздничный бонус)', bonus: 70 },
  26: { desc: '+60 бесплатных запросов', bonus: 60 },
  27: { desc: '+65 бесплатных запросов', bonus: 65 },
  28: { desc: '+70 бесплатных запросов', bonus: 70 },
  29: { desc: '+80 бесплатных запросов', bonus: 80 },
  30: { desc: '+150 бесплатных запросов — вы прошли весь календарь!', bonus: 150 }
};

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const login = req.query.login;
    if (!login) return res.status(400).json({ error: { message: 'Не передан login' } });
    const [claimedRaw] = await upstashPipeline([['GET', 'claimed_days:' + login]]);
    return res.status(200).json({ claimed: claimedRaw ? JSON.parse(claimedRaw) : [] });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: { message: 'Только POST/GET' } });

  const { login, day } = req.body;
  if (!login || !day || !REWARDS[day]) return res.status(400).json({ error: { message: 'Некорректный запрос' } });

  const [claimedRaw] = await upstashPipeline([['GET', 'claimed_days:' + login]]);
  const claimed = claimedRaw ? JSON.parse(claimedRaw) : [];
  if (claimed.includes(day)) return res.status(409).json({ error: { message: 'Награда за этот день уже получена' } });

  claimed.push(day);
  const reward = REWARDS[day];

  await upstashPipeline([
    ['SET', 'claimed_days:' + login, JSON.stringify(claimed)],
    ['INCRBY', 'bonus_' + login, reward.bonus]
  ]);

  res.status(200).json({ ok: true, desc: reward.desc, bonus: reward.bonus });
}
