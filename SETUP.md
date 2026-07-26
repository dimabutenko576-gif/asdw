# Klor AI - Setup & Deployment Guide

## 🚀 Что нового в v2.0

- ✅ **Multi-API Fallback**: Gemini → Groq → ChatGPT
- ✅ **Новые лимиты на чаты**: Free (10), Pro (30), Pro+ (100) чатов в день
- ✅ **Улучшенный UI**: Splash screen, отображение никнейма, мобильные исправления
- ✅ **Уведомления**: При выдаче тарифа через админку
- ✅ **SVG иконки**: Вместо эмодзи

---

## 🔧 Environment Variables (Vercel Settings)

Добавьте эти переменные в **Settings → Environment Variables** вашего Vercel проекта:

### Обязательные:
```
GEMINI_API_KEY = [ваш Google Gemini API ключ]
UPSTASH_REDIS_REST_URL = [ваш Upstash Redis URL]
UPSTASH_REDIS_REST_TOKEN = [ваш Upstash Redis токен]
```

### Рекомендуемые (для fallback):
```
GROQ_API_KEY = [ваш Groq API ключ]
OPENAI_API_KEY = [ваш OpenAI API ключ]
```

### Опциональные:
```
GOOGLE_CLIENT_ID = [ваш Google Client ID]
DEPLOY_HOOK_UR = [ваш Vercel Deploy Hook]
```

---

## 📋 Как получить API ключи

### Google Gemini
1. Перейдите на https://aistudio.google.com/app/apikey
2. Создайте новый API ключ
3. Скопируйте его в `GEMINI_API_KEY`

### Groq
1. Регистрация на https://console.groq.com
2. Создайте API ключ
3. Скопируйте в `GROQ_API_KEY`

### OpenAI
1. Перейдите на https://platform.openai.com/api-keys
2. Создайте новый ключ
3. Скопируйте в `OPENAI_API_KEY`

### Upstash Redis
1. Регистрация на https://upstash.com
2. Создайте Redis базу
3. Скопируйте REST URL и Token в соответствующие переменные

---

## 📊 Тарифы в v2.0

| Тариф | Чатов/день | Запросов/день | Цена |
|-------|-----------|---------------|------|
| Free  | 10        | 160           | Бесплатно |
| Pro   | 30        | 1,000         | $9.99/мес |
| Pro+  | 100       | Безлимит      | $29.99/мес |

---

## 🔄 Как работает API Fallback

1. **Попытка 1**: Gemini API
2. **Попытка 2**: Groq API (если Gemini недоступен)
3. **Попытка 3**: ChatGPT (если Groq недоступен)
4. **Ошибка**: "Технические неполадки" (если все недоступны)

✅ Все это **прозрачно** для пользователя - переключение происходит автоматически

---

## 🎯 Административные команды

### Выдать тариф пользователю
```
Action: setplan
Login: username
Plan: 'free' | 'pro' | 'pro+'
```

### Заблокировать пользователя
```
Action: ban
Login: username
Reason: причина блокировки
Until: 'forever' или timestamp
```

---

## 🐛 Troubleshooting

### Ошибка: "env.GEMINI_API_KEY should be string"
✅ Исправлено в v2.0 - `vercel.json` больше не содержит `env` секцию

### Все API недоступны
Проверьте что все ключи верны в Vercel Environment Variables

### Пользователь не видит никнейм
Никнейм сохраняется при регистрации и отображается в сайдбаре

---

## 📱 Мобильная оптимизация

- ✅ Фиксированный сайдбар для мобильных
- ✅ Список чатов не перекрывает чат
- ✅ Оптимизированный UI для маленьких экранов

---

## 🚀 Деплой на Vercel

1. Подключите репозиторий к Vercel
2. Добавьте все Environment Variables
3. Deploy

Vercel автоматически:
- Установит зависимости
- Запустит build команду
- Разместит файлы в `public/`
- Настроит API маршруты из `api/`

---

**Версия**: 2.0.0  
**Автор**: After Games  
**Лицензия**: PROPRIETARY
