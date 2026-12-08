// GitHub Pages: isi URL Worker setelah backend Anda diterbitkan.
const statistikEksternal = "";
(async () => {
  const status = document.querySelector("#visit-status");
  const list = document.querySelector("#visit-days");
  const localDay = new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
  const key = "humene-statistik-v1";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const now = Date.now();
  const days = saved.days || {};
  const fresh = !saved.id || now - saved.time > 30 * 60000;
  const id = fresh ? crypto.randomUUID?.() : saved.id;
  if (fresh) days[localDay] = (days[localDay] || 0) + 1;
  const oldest = new Date(now + 7 * 3600000 - 6 * 86400000)
    .toISOString()
    .slice(0, 10);
  for (const day of Object.keys(days))
    if (day < oldest) delete days[day];
  let stored = false;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ id, time: now, days }),
    );
    stored = true;
  } catch {}
  function render(today, counts) {
    const names = new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    for (let i = 0; i < 7; i++) {
      const date = new Date(
        Date.parse(today + "T00:00:00Z") - i * 86400000,
      );
      const day = date.toISOString().slice(0, 10);
      const line = document.createElement("li");
      const total = document.createElement("b");
      line.textContent = names.format(date);
      total.textContent = (counts[day] || 0) + " sesi";
      line.append(total);
      list.append(line);
    }
  }
  try {
    if (
      !statistikEksternal &&
      (location.protocol === "file:" ||
        location.hostname.endsWith(".github.io"))
    )
      throw new Error("static");
    const result = await fetch(
      statistikEksternal || "./api/kunjungan",
      {
        method: id ? "POST" : "GET",
        body: id || undefined,
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!result.ok) throw new Error("status");
    const stats = await result.json();
    render(
      stats.today,
      Object.fromEntries(stats.days.map((d) => [d.day, d.total])),
    );
    status.textContent =
      "Seluruh portal · sesi baru setelah jeda kunjungan 30 menit.";
  } catch {
    status.textContent = stored
      ? "Riwayat pada peramban ini · statistik seluruh portal belum tersedia."
      : "Statistik belum tersedia di peramban ini.";
    if (stored) render(localDay, days);
  }
})();
