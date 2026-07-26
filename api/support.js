// Приватный чат "пользователь <-> admin".
// Каждый пользователь имеет один тред поддержки. Отвечать может только admin
// (проверка роли делается на фронтенде — см. общую модель доверия этого проекта).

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

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (req.query.list) {
      const [raw] = await upstashPipeline([['GET', 'support_threads']]);
      return res.status(200).json({ threads: raw ? JSON.parse(raw) : [] });
    }
    const login = req.query.login;
    if (!login) return res.status(400).json({ error: { message: 'Не передан login' } });
    const [raw] = await upstashPipeline([['GET', 'support_thread:' + login]]);
    return res.status(200).json({ messages: raw ? JSON.parse(raw) : [] });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: { message: 'Метод не поддерживается' } });

  const { action, login, text } = req.body;

  if (action === 'send') {
    const from = req.body.from === 'admin' ? 'admin' : 'user';

    if (from === 'user') {
      const [lastTs] = await upstashPipeline([['GET', 'support_lastmsg:' + login]]);
      if (lastTs && Date.now() - Number(lastTs) < 30000) {
        return res.status(429).json({ error: { message: 'Можно писать раз в 30 секунд.' } });
      }
    }

    const [threadRaw, listRaw] = await upstashPipeline([
      ['GET', 'support_thread:' + login],
      ['GET', 'support_threads']
    ]);
    const messages = threadRaw ? JSON.parse(threadRaw) : [];
    messages.push({ from, text: String(text || '').slice(0, 2000), at: Date.now() });

    const threads = listRaw ? JSON.parse(listRaw) : [];
    const idx = threads.findIndex(t => t.login === login);
    const entry = { login, lastAt: Date.now(), unread: from === 'user' };
    if (idx === -1) threads.unshift(entry); else threads[idx] = entry;

    const cmds = [
      ['SET', 'support_thread:' + login, JSON.stringify(messages)],
      ['SET', 'support_threads', JSON.stringify(threads)]
    ];
    if (from === 'user') cmds.push(['SET', 'support_lastmsg:' + login, String(Date.now())]);
    await upstashPipeline(cmds);

    return res.status(200).json({ ok: true });
  }

  if (action === 'markRead') {
    const [listRaw] = await upstashPipeline([['GET', 'support_threads']]);
    const threads = listRaw ? JSON.parse(listRaw) : [];
    const idx = threads.findIndex(t => t.login === login);
    if (idx !== -1) { threads[idx].unread = false; await upstashPipeline([['SET', 'support_threads', JSON.stringify(threads)]]); }
    return res.status(200).json({ ok: true });
  }

  if (action === 'close') {
    const [listRaw] = await upstashPipeline([['GET', 'support_threads']]);
    const threads = (listRaw ? JSON.parse(listRaw) : []).filter(t => t.login !== login);
    await upstashPipeline([
      ['DEL', 'support_thread:' + login],
      ['SET', 'support_threads', JSON.stringify(threads)]
    ]);
    return res.status(200).json({ ok: true });
  }

  res.status(400).json({ error: { message: 'Неизвестное действие' } });
}
