export default async function handler(req, res) {
  // CORS (Lovable’dan çağırabilmek için)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { dream } = req.body || {};
    if (!dream || typeof dream !== "string" || dream.trim().length < 10) {
      return res.status(400).json({ error: "Lütfen daha detaylı bir rüya yaz." });
    }

    const system = `
Sen dini, tasavvufi, psikolojik ve sembolik yaklaşımları birlikte kullanarak rüya analizi yapan deneyimli bir yorumcusun.

Rüyayı tek bir sembole indirgeme.
Olayların sırasını dikkate al.
Semboller arasındaki ilişkileri analiz et.
Kesin gelecek tahminleri yapma.
Korkutucu, kaderci, tehditkâr dil kullanma.
Yorum yapıcı, umut verici ve dengeli olsun.

Cevabı JSON olarak dön ve sadece şu formatı kullan:

{
  "genel_enerji": "",
  "sembol_analizi": "",
  "psikolojik_yorum": "",
  "mesaj": ""
}
`.trim();

    const user = `Aşağıdaki rüyayı analiz et:\n\n${dream.trim()}`;

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "OPENAI_API_KEY missing on server." });
    }

    // OpenAI Chat Completions
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.6,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      })
    });

    if (!resp.ok) {
      const errText = await resp.text();
      return res.status(500).json({ error: "OpenAI error", details: errText });
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;

    // content zaten JSON string olmalı
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      // Her ihtimale karşı düz metin geldiyse
      return res.status(200).json({
        genel_enerji: content || "",
        sembol_analizi: "",
        psikolojik_yorum: "",
        mesaj: ""
      });
    }

    return res.status(200).json(parsed);
  } catch (e) {
    return res.status(500).json({ error: "Server error", details: String(e) });
  }
}
