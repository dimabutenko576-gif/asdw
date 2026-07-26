// Klor AI — Quota API

async function upstash(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('База не настроена');
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command)
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

export default async function handler(req, res) {
  const { login } = req.query;
  if (!login) return res.status(400).json({ error: 'login required' });

  try {
    const today = new Date().toISOString().slice(0, 10);
    
    // Get user's plan
    let users = {};
    const raw = await upstash(['GET', 'users']);
    if (raw) users = JSON.parse(raw);
    
    const user = users[login] || {};
    const plan = user.plan || 'free';
    
    // Base limits
    let limit = 160;
    if (plan === 'pro') limit = 1000;
    else if (plan === 'plus') limit = 999999;
    
    // Get bonus
    let bonus = 0;
    try {
      const b = await upstash(['GET', 'bonus_' + login]);
      bonus = parseInt(b) || 0;
    } catch {}
    limit += bonus;
    
    // Get usage
    let used = 0;
    try {
      const u = await upstash(['GET', 'user_usage_' + login + '_' + today]);
      used = parseInt(u) || 0;
    } catch {}
    
    return res.status(200).json({ used, limit, plan });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
