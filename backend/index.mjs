// Endpoint statistik. Satu token acak mewakili satu sesi.
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!path.endsWith("/api/kunjungan")) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("Tidak ditemukan", { status: 404 });
    }

    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    };
    const reply = (value, status = 200) =>
      Response.json(value, { status, headers });
    if (request.method !== "POST" && request.method !== "GET") {
      return reply({ error: "Metode tidak tersedia." }, 405);
    }

    const now = new Date();
    const dayKey = (date) =>
      new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 10);
    const today = dayKey(now);
    const start = dayKey(new Date(now.getTime() - 6 * 86400000));

    if (request.method === "POST") {
      if (Number(request.headers.get("Content-Length")) > 128)
        return reply({ error: "Token terlalu panjang." }, 400);
      const id = await request.text();
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
        return reply({ error: "Token sesi tidak valid." }, 400);
      await env.DB.prepare(
        "INSERT OR IGNORE INTO visits(session_id,day) VALUES (?,?)"
      ).bind(id, today).run();
    }
    const result = await env.DB.prepare(
      "SELECT day, COUNT(*) AS total FROM visits " +
      "WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day DESC"
    ).bind(start, today).all();
    return reply({ today, days: result.results });
  },
};
