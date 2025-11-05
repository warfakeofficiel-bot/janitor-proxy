
// Fichier pour Vercel (serverless function)
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Vérif token simple
  const clientToken = req.headers["x-proxy-token"] || "";
  const PROXY_TOKEN = process.env.PROXY_TOKEN || "";
  if (PROXY_TOKEN && clientToken !== PROXY_TOKEN) {
    return res.status(403).json({ error: "Forbidden: invalid proxy token" });
  }

  const OPENROUTER_KEY = process.env.OPENROUTER_KEY;
  if (!OPENROUTER_KEY) {
    return res.status(500).json({ error: "Server misconfigured: missing OPENROUTER_KEY" });
  }

  try {
    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json",
        // headers exigés par OpenRouter
        "HTTP-Referer": "https://janitorai.com/",
        "X-Title": "JanitorAI Proxy"
      },
      body: JSON.stringify(req.body),
    });

    const contentType = upstream.headers.get("content-type") || "application/json";
    const text = await upstream.text();

    // Propager status + content-type
    res.status(upstream.status).setHeader("Content-Type", contentType).send(text);
  } catch (err) {
    console.error("Proxy error:", err);
    res.status(502).json({ error: "Bad gateway" });
  }
}
