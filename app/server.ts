import dotenv from "dotenv";
dotenv.config();
import http from "http";

const TURN_KEY_ID = process.env.TURN_TOKEN_ID!;
const TURN_API_TOKEN = process.env.TURN_API_TOKEN!;
const ICE_TTL = 86_400;

async function getIceServers() {
  const res = await fetch(
    `https://rtc.live.cloudflare.com/v1/turn/keys/${TURN_KEY_ID}/credentials/generate-ice-servers`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TURN_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ttl: ICE_TTL }),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`cloudflare turn ${res.status}: ${text}`);
  }

  const data = await res.json()
  return data;
}

export const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/api/ice") {
    try {
      const iceServers = await getIceServers();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ iceServers }));
    } catch (e) {
      console.error("ice servers error:", e);
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "failed to fetch ice servers" }));
    }
    return;
  }

  res.writeHead(200);
  res.end("OK");
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});