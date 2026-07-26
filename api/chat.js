// Klor AI — Chat API Handler
// GROQ как основной API с подробным логированием

async function callGroq(systemPrompt, messages) {
  const apiKey = process.env.GROQ_API_KEY;
  console.log('[GROQ] Key exists:', !!apiKey, 'Key length:', apiKey?.length);
  
  if (!apiKey) {
    console.error('[GROQ] Нет ключа!');
    return null;
  }

  try {
    // ОЧЕНЬ ПРОСТОЙ формат для Groq
    const formattedMessages = [];
    
    // Добавляем систему
    formattedMessages.push({
      role: 'system',
      content: systemPrompt
    });
    
    // Добавляем история
    messages.forEach(msg => {
      formattedMessages.push({
        role: msg.role === 'assistant' || msg.role === 'bot' ? 'assistant' : 'user',
        content: typeof msg.content === 'string' ? msg.content : String(msg.content)
      });
    });

    const payload = {
      model: 'gemma2-9b-it',
      messages: formattedMessages,
      temperature: 0.7,
      max_tokens: 1024
    };
    
    console.log('[GROQ] Payload:', JSON.stringify(payload).substring(0, 100));
    console.log('[GROQ] Отправляю запрос на https://api.groq.com/openai/v1/chat/completions');
    
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log('[GROQ] Response status:', response.status);
    
    if (!response.ok) {
      const errText = await response.text();
      console.error('[GROQ] Error response:', errText.substring(0, 200));
      return null;
    }
    
    const data = await response.json();
    console.log('[GROQ] Data received:', data.choices ? 'YES' : 'NO');
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('[GROQ] Wrong response format');
      return null;
    }
    
    const text = data.choices[0].message.content;
    console.log('[GROQ] ✅ Успешно! Text length:', text?.length);
    return text;
  } catch (err) {
    console.error('[GROQ] Exception:', err.message, err.stack);
    return null;
  }
}

async function callGemini(systemPrompt, messages) {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log('[GEMINI] Key exists:', !!apiKey, 'Key length:', apiKey?.length);
  
  if (!apiKey) {
    console.error('[GEMINI] Нет ключа!');
    return null;
  }

  try {
    const contents = messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: typeof msg.content === 'string' 
        ? [{ text: msg.content }]
        : [{ text: String(msg.content) }]
    }));

    contents.unshift({
      role: 'user',
      parts: [{ text: systemPrompt }]
    });
    contents.splice(1, 0, {
      role: 'model',
      parts: [{ text: 'Понял.' }]
    });

    console.log('[GEMINI] Отправляю запрос...');
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + apiKey,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            topK: 40,
            maxOutputTokens: 2048
          }
        })
      }
    );

    console.log('[GEMINI] Response status:', response.status);
    
    if (!response.ok) {
      const errText = await response.text();
      console.error('[GEMINI] Error response:', errText);
      return null;
    }
    
    const data = await response.json();
    console.log('[GEMINI] ✅ Успешно!');
    if (!data.candidates || !data.candidates[0]) {
      console.error('[GEMINI] Неправильный формат ответа');
      return null;
    }
    
    return data.candidates[0].content.parts[0].text;
  } catch (err) {
    console.error('[GEMINI] Exception:', err.message);
    return null;
  }
}

async function callChatGPT(systemPrompt, messages) {
  const apiKey = process.env.OPENAI_API_KEY;
  console.log('[OPENAI] Key exists:', !!apiKey, 'Key length:', apiKey?.length);
  
  if (!apiKey) {
    console.error('[OPENAI] Нет ключа!');
    return null;
  }

  try {
    const formattedMessages = [
      { role: 'system', content: systemPrompt },
    ];
    
    messages.forEach(msg => {
      formattedMessages.push({
        role: msg.role,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
      });
    });

    console.log('[OPENAI] Отправляю запрос...');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: formattedMessages,
        temperature: 0.7,
        max_tokens: 2048
      })
    });

    console.log('[OPENAI] Response status:', response.status);
    
    if (!response.ok) {
      const errText = await response.text();
      console.error('[OPENAI] Error response:', errText);
      return null;
    }
    
    const data = await response.json();
    console.log('[OPENAI] ✅ Успешно!');
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('[OPENAI] Неправильный формат ответа');
      return null;
    }
    
    return data.choices[0].message.content;
  } catch (err) {
    console.error('[OPENAI] Exception:', err.message);
    return null;
  }
}

// ГЛАВНАЯ ФУНКЦИЯ - GROQ ПЕРВЫЙ!
async function callAI(systemPrompt, messages) {
  console.log('[AI] ===== НАЧАЛО ЗАПРОСА =====');
  
  // Пробуем Groq первым
  console.log('[AI] Пробуем Groq...');
  let response = await callGroq(systemPrompt, messages);
  if (response) {
    console.log('[AI] ✅ Groq успешно ответил');
    return response;
  }
  
  // Если Groq не работает, пробуем Gemini
  console.log('[AI] Groq failed, пробуем Gemini...');
  response = await callGemini(systemPrompt, messages);
  if (response) {
    console.log('[AI] ✅ Gemini успешно ответил');
    return response;
  }
  
  // Если Gemini не работает, пробуем ChatGPT
  console.log('[AI] Gemini failed, пробуем ChatGPT...');
  response = await callChatGPT(systemPrompt, messages);
  if (response) {
    console.log('[AI] ✅ ChatGPT успешно ответил');
    return response;
  }
  
  // Если ничего не работает
  console.error('[AI] ❌ Все сервисы недоступны');
  throw new Error('Все сервисы AI недоступны. Пожалуйста, попробуйте позже.');
}

async function upstash(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('База данных не настроена');
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command)
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function incrementUsage(userLogin) {
  const today = new Date().toISOString().slice(0, 10);
  
  // Increment today's usage
  await upstash(['INCR', 'usage_' + today]);
  
  // Increment user's today usage
  await upstash(['INCR', 'user_usage_' + userLogin + '_' + today]);
  
  // Increment total
  await upstash(['INCR', 'usage_total']);
}

async function getUserQuota(userLogin) {
  const today = new Date().toISOString().slice(0, 10);
  
  // Get user's plan
  let users = {};
  try {
    const raw = await upstash(['GET', 'users']);
    if (raw) users = JSON.parse(raw);
  } catch {}
  
  const user = users[userLogin] || {};
  const plan = user.plan || 'free';
  
  // Base limits
  let dailyLimit = 160;
  if (plan === 'pro') dailyLimit = 1000;
  else if (plan === 'plus') dailyLimit = 999999;
  
  // Get bonus quota
  let bonus = 0;
  try {
    const b = await upstash(['GET', 'bonus_' + userLogin]);
    bonus = parseInt(b) || 0;
  } catch {}
  
  dailyLimit += bonus;
  
  // Get today's usage
  let used = 0;
  try {
    const u = await upstash(['GET', 'user_usage_' + userLogin + '_' + today]);
    used = parseInt(u) || 0;
  } catch {}
  
  return { used, limit: dailyLimit, plan };
}

export default async function handler(req, res) {
  console.log('[HANDLER] Запрос пришел:', req.method);
  
  // САМАЯ ПЕРВАЯ ПРОВЕРКА - ЕСТЬ ЛИ КЛЮЧИ?
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  
  console.log('[CHECK] GROQ_API_KEY exists:', !!groqKey, groqKey?.slice(0, 10));
  console.log('[CHECK] GEMINI_API_KEY exists:', !!geminiKey, geminiKey?.slice(0, 10));
  console.log('[CHECK] OPENAI_API_KEY exists:', !!openaiKey, openaiKey?.slice(0, 10));
  
  if (!groqKey && !geminiKey && !openaiKey) {
    console.error('[FATAL] НИ ОДИН АПИ КЛЮЧ НЕ УСТАНОВЛЕН!');
    return res.status(500).json({
      error: { message: 'API ключи не установлены. Добавьте их в Vercel Environment Variables.' }
    });
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Только POST' } });
  }

  const { system, messages, userLogin } = req.body;
  console.log('[HANDLER] userLogin:', userLogin, 'messages count:', messages?.length, 'system length:', system?.length);

  if (!system || !messages || !userLogin) {
    console.error('[HANDLER] Отсутствуют параметры:', {system: !!system, messages: !!messages, userLogin: !!userLogin});
    return res.status(400).json({ error: { message: 'Отсутствуют параметры' } });
  }

  try {
    console.log('[HANDLER] Проверяю квоту...');
    // Check quota
    const quota = await getUserQuota(userLogin);
    console.log('[HANDLER] Квота:', quota);
    
    if (quota.used >= quota.limit) {
      console.log('[HANDLER] Лимит превышен');
      return res.status(429).json({
        error: { message: 'Лимит запросов исчерпан. Попробуйте завтра или приобретите Pro тариф.' }
      });
    }

    console.log('[HANDLER] Вызываю callAI...');
    // Call AI (Groq primary, then Gemini, then ChatGPT)
    const response = await callAI(system, messages);
    console.log('[HANDLER] Ответ получен:', response?.substring(0, 50));
    
    if (!response) {
      console.error('[HANDLER] Ответ пустой!');
      return res.status(500).json({
        error: { message: 'Все сервисы AI недоступны. Проверьте API ключи.' }
      });
    }
    
    // Increment usage
    console.log('[HANDLER] Увеличиваю usage...');
    await incrementUsage(userLogin);

    console.log('[HANDLER] Отправляю ответ клиенту');
    return res.status(200).json({
      content: [{ type: 'text', text: response }],
      usage: { used: quota.used + 1, limit: quota.limit }
    });
  } catch (err) {
    console.error('[HANDLER] ❌ ОШИБКА:', err.message, err.stack);
    return res.status(500).json({
      error: { message: err.message || 'Ошибка при получении ответа' }
    });
  }
}
