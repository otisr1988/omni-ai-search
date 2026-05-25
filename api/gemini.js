export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Try Gemini first
  try {
    const geminiResponse = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=AIzaSyBwveAmwWGImmm9SDmhIR0CM93SjKzIFMk',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const geminiData = await geminiResponse.json();

    if (!geminiData.error && geminiData.candidates?.[0]?.content?.parts?.[0]?.text) {
      const text = geminiData.candidates[0].content.parts[0].text;
      return res.status(200).json({
        model: 'Gemini 2.0 Flash',
        response: text,
      });
    }
  } catch (e) {
    // Gemini failed, try Groq
  }

  // Fallback to Groq
  try {
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer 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',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const groqData = await groqResponse.json();

    if (groqData.choices?.[0]?.message?.content) {
      const text = groqData.choices[0].message.content;
      return res.status(200).json({
        model: 'Groq Llama 3',
        response: text,
      });
    }
  } catch (error) {
    return res.status(500).json({ error: 'Both AI services failed: ' + error.message });
  }

  return res.status(500).json({ error: 'No response from AI services' });
}
