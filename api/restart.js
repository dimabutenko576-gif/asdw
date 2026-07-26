// Экстренный рестарт: вызывает Vercel Deploy Hook, который заново
// разворачивает проект (свежий рантайм, весь временный кэш сброшен).
// Настоящей "перезагрузки без деплоя" не существует в serverless-среде —
// это официальный и самый близкий к этому механизм.
//
// Как настроить (один раз):
// Vercel -> ваш проект -> Settings -> Git -> Deploy Hooks -> Create Hook
// (branch: main) -> скопировать URL -> вписать в переменную DEPLOY_HOOK_URL

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: { message: 'Только POST-запросы' } });

  const hookUrl = process.env.DEPLOY_HOOK_URL;
  if (!hookUrl) {
    return res.status(500).json({ error: { message: 'DEPLOY_HOOK_URL не настроен в переменных окружения Vercel' } });
  }

  try {
    const response = await fetch(hookUrl, { method: 'POST' });
    if (!response.ok) {
      return res.status(500).json({ error: { message: 'Vercel отклонил запрос на рестарт (код ' + response.status + ')' } });
    }
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: { message: err.message } });
  }
}
