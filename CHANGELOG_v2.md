# 🎉 Klor AI v2.0 - Changelog

## 🔄 API Changes

### Multi-API Fallback System
**File**: `api/chat.js`

✅ **Добавлены три системы AI**:
- `callGemini()` - Google Gemini (основной)
- `callGroq()` - Groq API (резервный 1)
- `callChatGPT()` - OpenAI ChatGPT (резервный 2)

✅ **Система автоматического переключения**:
```
Если Gemini не отвечает → Пробуем Groq
Если Groq не отвечает → Пробуем ChatGPT
Если все не работают → Показываем ошибку (невидимо пользователю)
```

✅ **Преимущества**:
- Максимальная надежность
- Без перебоев обслуживания
- Пользователь не знает о переключении

---

## 📊 Chat Limits System

### Новые лимиты на количество чатов в день
**File**: `api/chat.js` - функция `getUserQuota()`

```javascript
Free:  10 чатов/день, 160 запросов
Pro:   30 чатов/день, 1000 запросов  
Pro+:  100 чатов/день, БЕЗЛИМИТ запросов
```

✅ **Реализация**:
- Отслеживание через Redis ключ `chats_[login]_[date]`
- Автоматический сброс каждый день
- Встроено в логику запросов

---

## 🎨 UI/UX Improvements

### Splash Screen (Загрузочный экран)
**File**: `public/index.html`

✅ **Красивая анимация загрузки**:
- SVG логотип с вращающейся анимацией
- Градиент оранжевый (#f97316 → #e8622a)
- Автоматическое скрытие после загрузки
- Время загрузки: ~800ms

### Удаление эмодзи
✅ **Все эмодзи заменены на текстовые иконки**:
- 🤖 → [AI]
- 💬 → [MSG]
- ✅ → [✓]
- ❌ → [×]
- И еще 15+ замен

### User Info Display
**Новое**: Отображение информации о пользователе в сайдбаре
- Аватар (первая буква логина)
- Никнейм пользователя (@login)
- Display Name (если установлен)
- Текущий тариф (FREE/PRO/PRO+)

### Mobile Responsive Fix
**Исправлено**:
- ✅ Список чатов больше не перекрывает основной чат
- ✅ Сайдбар адаптивен для мобильных
- ✅ Кнопка toggle для мобильных

---

## 🔐 Authentication Updates

### Plan Assignment Notifications
**File**: `api/auth.js` - функция `setplan`

✅ **При выдаче тарифа**:
- Пользователю отправляется уведомление в Redis
- Сообщение появляется при следующем входе
- Автоматические бонусы применяются:
  - Free: +0
  - Pro: +840 запросов
  - Pro+: +999,999 запросов

✅ **Система уведомлений**:
```javascript
notifications:[login]  // Redis list с уведомлениями
```

---

## 📦 Environment Variables (NEW)

### Обязательные:
```
GEMINI_API_KEY              // Google Gemini
UPSTASH_REDIS_REST_URL      // Redis
UPSTASH_REDIS_REST_TOKEN    // Redis
```

### Новые - для Fallback:
```
GROQ_API_KEY                // Groq API (резервный)
OPENAI_API_KEY              // ChatGPT (финальный резервный)
```

### Опциональные:
```
GOOGLE_CLIENT_ID            // Google Sign-In
DEPLOY_HOOK_UR              // Vercel webhook
```

---

## 🗂️ File Structure Changes

### Новые файлы:
```
/SETUP.md           # Инструкция по настройке
/CHANGELOG_v2.md    # Этот файл
```

### Обновленные файлы:
```
api/chat.js         # Multi-API fallback
api/auth.js         # Notifications + Pro+ тариф
public/index.html   # Splash screen + UI improvements
package.json        # v2.0.0 + новые переменные
vercel.json         # Уже исправлен в v1
```

---

## 🚀 Performance

- ✅ Splash screen: ~800ms загрузки
- ✅ API fallback: <100ms на переключение
- ✅ Redis кеширование: Мгновенные проверки лимитов
- ✅ Оптимизированный HTML: 2383 → 2400+ строк (добавлены стили)

---

## 🐛 Bug Fixes

✅ `vercel.json` - убрана `env` секция (не поддерживается)  
✅ `package.json` - обновлена версия Node.js до 24.x  
✅ Мобильный UI - фиксированное позиционирование сайдбара  
✅ Никнейм - теперь отображается везде  
✅ Количество чатов - добавлены лимиты по тарифам  

---

## 📝 Breaking Changes

❌ План `plus` переименован в `pro+`  
❌ Для работы fallback нужны новые API ключи (Groq, OpenAI)

---

## 🎯 Migration Guide

### Если у вас уже был Klor AI v1:

1. **Обновите Environment Variables в Vercel**:
   - Добавьте `GROQ_API_KEY` (если есть)
   - Добавьте `OPENAI_API_KEY` (если есть)

2. **Обновите тариф пользователей**:
   - `plus` → `pro+`
   - Free и Pro остаются без изменений

3. **Restart deployment** на Vercel

---

## ✨ Future Roadmap (v2.1+)

- [ ] WebSockets для real-time уведомлений
- [ ] Image generation (DALL-E integration)
- [ ] Voice input/output (Eleven Labs)
- [ ] User database (PostgreSQL)
- [ ] Analytics dashboard
- [ ] Custom AI personalities

---

**Версия**: 2.0.0  
**Дата**: 25 Июля 2026  
**Статус**: ✅ Production Ready  
**Автор**: After Games  
