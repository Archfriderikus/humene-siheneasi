(() => {
  const portal = window.PORTAL;
  const origins = [
    ["Gunungsitoli", "Kota Gunungsitoli", /gunung\s*sitoli/],
    [
      "Nias Selatan",
      "Teluk Dalam, Nias Selatan",
      /nias selatan|teluk\s*dalam/,
    ],
    ["Pusat Nias Utara", "Lotu, Nias Utara", /nias utara|\blotu\b/],
    ["Nias Barat", "Lahomi, Nias Barat", /nias barat|\blahomi\b/],
    [
      "Kabupaten Nias",
      "Gido, Kabupaten Nias",
      /kabupaten nias\b|\bgido\b|^(dari )?nias$|dari nias[?!. ]*$/,
    ],
  ];
  const destination = "1.11178,97.3908";
  const log = document.querySelector("#chat-log");
  const panel = document.querySelector("#chat-panel");
  const toggle = document.querySelector("#chat-open");
  const input = document.querySelector("#chat-input");

  function bubble(text, mine = false) {
    const box = document.createElement("div");
    box.className = mine ? "bubble mine" : "bubble";
    box.textContent = text;
    log.append(box);
    log.scrollTop = log.scrollHeight;
    return box;
  }
  function link(box, label, url) {
    const a = document.createElement("a");
    a.textContent = label;
    a.href = url;
    if (url.startsWith("https://")) {
      a.target = "_blank";
      a.rel = "noopener";
    } else {
      a.onclick = () => openChat(false);
    }
    box.append(a);
  }
  function route(origin) {
    const box = bubble(
      "Dari " +
        origin[1] +
        ", tujuan Anda adalah titik rujukan " +
        portal.village +
        " di Tugala Oyo. Buka peta untuk melihat pilihan jalan, jarak, dan perkiraan waktu yang tersedia. Titik berangkat bisa diganti sesuai posisi Anda.",
    );
    const query = new URLSearchParams({
      api: "1",
      origin: origin[1] + ", Sumatera Utara, Indonesia",
      destination,
      travelmode: "driving",
    });
    link(
      box,
      "Lihat rute di Google Maps",
      "https://www.google.com/maps/dir/?" + query,
    );
  }
  function originMenu() {
    const box = bubble("Anda berangkat dari mana?");
    for (const item of origins) {
      const button = document.createElement("button");
      button.textContent = item[0];
      button.onclick = () => ask("Dari " + item[0]);
      box.append(button);
    }
  }

  // Pencarian jawaban lokal dengan kemiripan vektor TF-IDF.
  const stop = new Set(
    "di ke dan yang apa itu saya mau ingin dari tolong bagaimana dong ada untuk ini desa tentang apakah berapa nya".split(
      " ",
    ),
  );
  function words(s) {
    return s
      .toLowerCase()
      .normalize("NFKC")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => w && !stop.has(w));
  }
  const docs = [];
  function add(title, cues, answer, anchor) {
    docs.push({
      title,
      terms: new Set(words(title + " " + cues + " " + answer)),
      answer,
      anchor,
    });
  }
  add(
    "Profil desa",
    "sejarah kenalkan kenali letak lokasi dimana alamat kecamatan kabupaten berada",
    portal.profile,
    "#profil",
  );
  add(
    "Layanan warga",
    "pelayanan tersedia layanan apa saja daftar",
    portal.services.map((s) => s.name).join(", ") ||
      "Belum ada layanan yang tercantum.",
    "#layanan",
  );
  add(
    "Kabar desa",
    "berita pengumuman terbaru kegiatan",
    portal.news.map((n) => n.name).join(", ") ||
      "Belum ada kabar yang tercantum.",
    "#kabar",
  );
  add(
    "Video desa",
    "tonton dokumentasi film",
    "Video desa dapat diputar pada bagian Profil Desa.",
    "#profil",
  );
  add(
    "Riwayat pengunjung",
    "jumlah statistik kunjungan ramai pengunjung",
    "Lihat jumlah sesi kunjungan harian pada bagian Riwayat pengunjung.",
    "#kunjungan",
  );
  for (const [records, anchor] of [
    [portal.services, "#layanan"],
    [portal.news, "#kabar"],
    [portal.places, "#peta"],
  ]) {
    for (const row of records) add(row.name, "", row.text, anchor);
  }
  function weight(term) {
    const frequency = docs.filter((doc) =>
      doc.terms.has(term),
    ).length;
    return 1 + Math.log((1 + docs.length) / (1 + frequency));
  }
  function best(query) {
    const terms = [...new Set(words(query))];
    const norm = terms.reduce((n, t) => n + weight(t) ** 2, 0);
    let score = 0,
      result;
    for (const doc of docs) {
      const overlap = terms.filter((t) => doc.terms.has(t));
      const magnitude = [...doc.terms].reduce(
        (n, t) => n + weight(t) ** 2,
        0,
      );
      const similarity =
        overlap.reduce((n, t) => n + weight(t) ** 2, 0) /
        (Math.sqrt(norm * magnitude) || 1);
      const title = words(doc.title);
      const rank =
        similarity +
        (title.length && title.every((t) => terms.includes(t))
          ? 0.65
          : 0);
      if (rank > score) {
        result = doc;
        score = rank;
      }
    }
    return score >= 0.18 ? result : null;
  }
  const chips = document.querySelector(".suggestions");
  const modelButton = document.querySelector("#ai-enable");
  const modelStatus = document.querySelector("#ai-status");
  let engine;
  let busy = false;
  let lastFacts = [];
  let misses = 0;
  const history = [];
  function suggest(items) {
    chips.replaceChildren();
    for (const label of items) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = () => ask(label);
      chips.append(button);
    }
  }
  modelButton.onclick = async () => {
    modelButton.disabled = true;
    try {
      if (!navigator.gpu || !(await navigator.gpu.requestAdapter()))
        throw new Error("gpu");
      modelStatus.textContent = "Menyiapkan mesin AI…";
      const { CreateMLCEngine } = await import(
        "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/lib/index.js"
      );
      engine = await CreateMLCEngine(
        "Qwen2.5-0.5B-Instruct-q4f32_1-MLC",
        {
          initProgressCallback(report) {
            modelStatus.textContent =
              "Menyiapkan model: " +
              Math.round(report.progress * 100) +
              "%";
          },
        },
      );
      modelStatus.textContent =
        "AI siap. Pesan diproses di perangkat ini.";
      modelButton.hidden = true;
      modelButton.closest("details").open = false;
      bubble(
        "Mode AI sudah siap. Silakan lanjutkan percakapan kita.",
      );
    } catch (err) {
      modelButton.disabled = false;
      modelStatus.textContent =
        err.message === "gpu"
          ? "WebGPU belum tersedia di peramban ini. Chat ringan tetap aktif."
          : "Model belum berhasil dimuat. Coba lagi atau lanjutkan dengan chat ringan.";
    }
  };
  const defaults = [
    "Ceritakan desa ini",
    "Wisata desa",
    "Rute ke desa",
  ];
  suggest(defaults);
  async function ask(raw) {
    const q = raw.trim();
    if (!q || busy) return;
    bubble(q, true);
    const lower = q.toLowerCase().normalize("NFKC");
    const origin = origins.find((item) => item[2].test(lower));
    const routeIntent =
      /rute|jalur|petunjuk jalan|berangkat|cara (ke|menuju)|jalan (dari|ke)|arah dari|menuju desa/.test(
        lower,
      );
    let facts = window.FAKTA_DESA.filter((f) =>
      f.match.test(lower),
    );
    const follow =
      /sumber|tahun berapa|data kapan|dari mana data|yang (tadi|perempuan|laki)|perempuannya|laki.lakinya|lebih rinci|jelaskan lagi/.test(
        lower,
      );
    if (
      lastFacts.length &&
      follow &&
      (!facts.length || /perempuan|laki.laki/.test(lower))
    )
      facts = lastFacts;
    const doc = best(q);
    const first = facts[0];
    const greeting =
      /^(hai+|halo+|hallo+|hello|hi|hei|ya[’']?ahowu|selamat (pagi|siang|sore|malam))([\s!,.?]*(chat|kak|min|asisten|asi|semua))?[\s!,.?]*$/i.test(
        lower,
      );
    const identity =
      /siapa (anda|kamu|kakak|namamu)|(?:anda|kamu) (ini )?siapa|nama (anda|kamu)|ini siapa|who are you/.test(
        lower,
      );
    const thanks = /^(makasih|terima kasih|thanks|trims)\b/.test(
      lower,
    );
    let answer = "",
      links = [],
      options = defaults;
    if (routeIntent || (origin && !first && !identity)) {
      if (origin) route(origin);
      else originMenu();
      lastFacts = [];
      history.push(
        { role: "user", content: q },
        {
          role: "assistant",
          content: origin
            ? "Rute dari " + origin[1] + " ke desa."
            : "Anda berangkat dari mana?",
        },
      );
      if (history.length > 8) history.splice(0, history.length - 8);
      suggest(["Wisata desa", "Sekolah di desa"]);
      return;
    }
    if (first) {
      lastFacts = facts;
      const period = /tahun berapa|data kapan/.test(lower);
      const source = /sumber|dari mana data/.test(lower);
      answer = facts.map((f) => f.text).join("\n\n");
      links = facts.flatMap((f) => f.sources);
      if (source && links.length)
        answer =
          "Untuk " +
          first.title.toLowerCase() +
          ", Anda bisa membuka rujukan berikut dan melihat tabel aslinya.";
      else if (
        period &&
        first.text.match(/(?:semester I )?20\d{2}/i)
      )
        answer =
          "Angka " +
          first.title.toLowerCase() +
          " tadi merujuk pada " +
          first.text.match(/(?:semester I )?20\d{2}/i)[0] +
          ".";
      else if (
        /perempuan|laki.laki/.test(lower) &&
        /Penduduk|Kepala keluarga/.test(first.title)
      ) {
        const group = /perempuan/.test(lower)
          ? "perempuan"
          : "laki-laki";
        const n = first.text.match(
          new RegExp("(\\d+) (?:orang )?" + group),
        );
        if (n)
          answer =
            "Pada semester I 2024, ada " +
            n[1] +
            " " +
            first.title.toLowerCase() +
            " " +
            group +
            " yang tercatat di desa.";
      }
      options = links.length
        ? ["Apa sumbernya?", "Ceritakan desa ini"]
        : defaults;
    } else if (identity) {
      answer =
        "Saya Asi, asisten digital Humene Siheneasi. Kalau ini kunjungan pertama Anda, saya bisa mengajak Anda mengenal desanya. Mau mulai dari kehidupan warga atau tempat yang bisa dikunjungi?";
      options = ["Pekerjaan warga", "Wisata desa", "Rute ke desa"];
    } else if (greeting) {
      answer =
        "Ya’ahowu! Senang berjumpa dengan Anda. Sedang ingin mengenal desa, atau sudah punya rencana berkunjung?";
    } else if (thanks) {
      answer =
        "Sama-sama! Ya’ahowu. Kalau masih ada yang ingin Anda ketahui tentang desa, silakan tanya.";
    } else if (/apa kabar|gimana kabar(mu| anda)/.test(lower)) {
      answer =
        "Ya’ahowu! Saya siap menemani Anda menjelajahi desa. Apa yang membuat Anda penasaran hari ini?";
    } else if (
      /cerita|kenal|tentang desa|profil desa|bisa apa/.test(lower)
    ) {
      answer =
        portal.profile +
        " Mau kenalan dengan warganya dulu, atau melihat sekolah yang ada di sini?";
      options = [
        "Jumlah penduduk",
        "Sekolah di desa",
        "Wisata desa",
      ];
      links = [["Lihat profil dan video desa", "#profil"]];
    } else if (doc) {
      answer = doc.answer;
      links = [["Lihat " + doc.title, doc.anchor]];
    } else {
      answer =
        misses++ % 2 === 0
          ? "Saya belum menangkap maksudnya. Anda sedang mencari cerita tentang warga, sesuatu yang bisa dikunjungi, atau informasi layanan?"
          : "Boleh ceritakan sedikit lagi? Misalnya, kalau sedang merencanakan kunjungan, sebutkan kota keberangkatan Anda.";
    }
    if (!first && !thanks) lastFacts = [];
    if (engine && !routeIntent && !first && !identity) {
      busy = true;
      const field = document.querySelector("#chat-form button");
      field.disabled = true;
      const pending = bubble(
        "Sebentar, saya sedang menyusun jawaban…",
      );
      try {
        const grounding = [
          portal.profile,
          ...window.FAKTA_DESA.map((f) => f.text),
          doc?.answer || "",
        ].join("\n");
        const result = await engine.chat.completions.create({
          messages: [
            {
              role: "system",
              content:
                "Nama Anda Asi. Anda asisten digital Humene Siheneasi. Jawab singkat dengan bahasa Indonesia yang ramah. Tanggapi sapaan dan konteks percakapan. Pakai fakta desa hanya dari catatan berikut. Jangan membuat angka, kontak, alamat, atau lokasi. Jika tidak tersedia, jelaskan secara wajar.\n" +
                grounding,
            },
            ...history.slice(-6),
            { role: "user", content: q },
          ],
          temperature: 0.45,
          max_tokens: 150,
        });
        answer =
          result.choices[0]?.message?.content?.trim() || answer;
      } catch {
        modelStatus.textContent =
          "AI belum dapat menjawab. Mode ringan aktif.";
        engine = undefined;
        modelButton.hidden = false;
        modelButton.disabled = false;
      } finally {
        pending.remove();
        busy = false;
        field.disabled = false;
      }
    }
    const box = bubble(answer);
    for (const [label, url] of links) link(box, label, url);
    history.push(
      { role: "user", content: q },
      { role: "assistant", content: answer },
    );
    if (history.length > 8) history.splice(0, history.length - 8);
    suggest(options);
    log.scrollTop = log.scrollHeight;
  }
  function openChat(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      if (!log.children.length)
        bubble(
          "Ya’ahowu! Saya Asi, asisten desa. Mau dengar cerita tentang Humene Siheneasi, atau ada yang ingin Anda tanyakan?",
        );
      input.focus();
    } else toggle.focus();
  }
  toggle.onclick = () => openChat(panel.hidden);
  document.querySelector("#chat-close").onclick = () =>
    openChat(false);
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") openChat(false);
  });
  document.querySelector("#chat-form").onsubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    ask(input.value);
    input.value = "";
    input.focus();
  };
})();
