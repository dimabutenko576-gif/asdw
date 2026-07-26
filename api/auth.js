// Klor AI — Серверная аутентификация
// Пароли хранятся только в виде bcrypt-хешей. Никогда в открытом виде.

import bcrypt from 'bcryptjs';

async function upstash(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('База данных не настроена (UPSTASH_REDIS_REST_URL/TOKEN)');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command)
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function loadUsers() {
  const raw = await upstash(['GET', 'users']);
  const users = raw ? JSON.parse(raw) : {};
  const admin = users['admin'];
  if (!admin || !admin.passwordHash) {
    users['admin'] = {
      passwordHash: bcrypt.hashSync('admin112233', 10),
      displayName: 'Administrator',
      isAdmin: true, warnings: 0, banned: null,
      plan: 'plus', authProvider: 'local'
    };
    await upstash(['SET', 'users', JSON.stringify(users)]);
  }
  return users;
}

async function saveUsers(users) {
  await upstash(['SET', 'users', JSON.stringify(users)]);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: { message: 'Только POST-запросы' } });
  const { action } = req.body;

  try {
    // ── REGISTER ──
    if (action === 'register') {
      const { login, password, email, displayName, birthdate, gender } = req.body;
      if (!login || !password) return res.status(400).json({ error: { message: 'Заполните логин и пароль' } });
      if (!/^[a-zA-Z0-9_\.]{3,32}$/.test(login)) return res.status(400).json({ error: { message: 'Недопустимый логин' } });

      const users = await loadUsers();
      if (users[login]) return res.status(409).json({ error: { message: 'Такой логин уже существует' } });

      const passwordHash = bcrypt.hashSync(password, 10);
      const userId = await upstash(['INCR', 'user_id_counter']);
      const idStr = String(userId).padStart(5, '0');
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();

      users[login] = {
        passwordHash, email: email || null, displayName: displayName || login,
        birthdate: birthdate || null, gender: gender || null,
        isAdmin: false, warnings: 0, banned: null,
        plan: 'free', authProvider: 'local',
        userId: idStr, registeredAt: Date.now(),
        registeredIp: ip || null
      };
      await saveUsers(users);
      return res.status(200).json({ ok: true, login, isAdmin: false, userId: idStr });
    }

    // ── LOGIN ──
    if (action === 'login') {
      const { login, password } = req.body;
      const users = await loadUsers();
      const u = users[login];
      if (!u || !u.passwordHash) return res.status(401).json({ error: { message: 'Неверный логин или пароль' } });
      if (!bcrypt.compareSync(password, u.passwordHash)) return res.status(401).json({ error: { message: 'Неверный логин или пароль' } });
      if (u.banned && (u.banned.until === 'forever' || Date.now() < u.banned.until)) {
        return res.status(403).json({ banned: true, banned_info: u.banned });
      }
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      u.lastLoginAt = Date.now(); u.lastLoginIp = ip || null;
      await saveUsers(users);
      return res.status(200).json({ ok: true, login, isAdmin: !!u.isAdmin, plan: u.plan || 'free', displayName: u.displayName || login });
    }

    // ── LIST USERS (admin) ──
    if (action === 'listUsers') {
      const users = await loadUsers();
      // Strip password hashes before returning
      const safe = {};
      for (const [k, v] of Object.entries(users)) {
        safe[k] = { ...v, passwordHash: undefined };
      }
      return res.status(200).json({ users: safe });
    }

    // ── SET PLAN (admin) ──
    if (action === 'setplan') {
      const { login, plan } = req.body;
      if (!['free','pro','plus'].includes(plan)) return res.status(400).json({ error: { message: 'Недопустимый тариф' } });
      const users = await loadUsers();
      if (!users[login]) return res.status(404).json({ error: { message: 'Пользователь не найден' } });
      users[login].plan = plan;

      // Set bonus quotas based on plan
      const bonus = plan === 'plus' ? 999999 : plan === 'pro' ? 840 : 0;
      await upstash(['SET', 'bonus_' + login, String(bonus)]);

      await saveUsers(users);
      return res.status(200).json({ ok: true });
    }

    // ── BAN ──
    if (action === 'ban') {
      const { login, reason, until } = req.body;
      const users = await loadUsers();
      if (!users[login]) return res.status(404).json({ error: { message: 'Пользователь не найден' } });
      users[login].banned = { reason: reason || 'Нарушение правил', until: until || 'forever', at: Date.now() };
      await saveUsers(users);
      return res.status(200).json({ ok: true });
    }

    // ── UNBAN ──
    if (action === 'unban') {
      const { login } = req.body;
      const users = await loadUsers();
      if (!users[login]) return res.status(404).json({ error: { message: 'Пользователь не найден' } });
      users[login].banned = null;
      await saveUsers(users);
      return res.status(200).json({ ok: true });
    }

    // ── WARN ──
    if (action === 'warn') {
      const { login, reason } = req.body;
      const users = await loadUsers();
      if (!users[login]) return res.status(404).json({ error: { message: 'Пользователь не найден' } });
      users[login].warnings = (users[login].warnings || 0) + 1;
      users[login].lastWarning = { reason: reason || '', at: Date.now() };
      await saveUsers(users);
      return res.status(200).json({ ok: true, warnings: users[login].warnings });
    }

    return res.status(400).json({ error: { message: 'Неизвестное действие: ' + action } });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message } });
  }
}
