const form = document.querySelector("#edit"),
  statusBox = document.querySelector("#status");
const draftKey = "humene-portal-draft-v1";
let model = JSON.parse(JSON.stringify(window.PORTAL));
try {
  const draft = JSON.parse(localStorage.getItem(draftKey));
  if (
    draft &&
    ["services", "news", "places"].every((key) =>
      Array.isArray(draft[key]),
    )
  ) {
    model = draft;
    statusBox.textContent = "Draf pada peramban ini telah dimuat.";
  }
} catch {}
const identity = {
  brand: "Nama portal",
  village: "Nama desa",
  region: "Kecamatan dan kabupaten",
  intro: "Pengantar beranda",
  profile: "Profil desa",
};
const groups = {
  services: "Layanan",
  news: "Kabar",
  places: "Lokasi peta",
};
function field(parent, key, label, value) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const input = document.createElement(
    ["text", "profile", "intro"].includes(key)
      ? "textarea"
      : "input",
  );
  if (key === "lat" || key === "lon") {
    input.type = "number";
    input.step = "any";
    const max = key === "lat" ? 85 : 180;
    input.min = -max;
    input.max = max;
  }
  input.dataset.key = key;
  input.required = true;
  input.value = value ?? "";
  wrap.append(input);
  parent.append(wrap);
}
function button(title, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = title;
  b.className = "secondary";
  b.onclick = action;
  return b;
}
function record(list, key, row) {
  const block = document.createElement("div");
  block.className = "record";
  field(block, "name", "Nama atau judul", row.name);
  field(block, "text", "Keterangan", row.text);
  if (key === "places") {
    field(block, "lat", "Lintang (derajat desimal)", row.lat);
    field(block, "lon", "Bujur (derajat desimal)", row.lon);
  }
  block.append(
    button("Hapus entri", () => {
      if (key === "places" && list.children.length === 1) {
        statusBox.textContent =
          "Sisakan setidaknya satu titik peta.";
        return;
      }
      block.remove();
    }),
  );
  list.append(block);
}
for (const [key, label] of Object.entries(identity))
  field(
    document.querySelector("#identity"),
    key,
    label,
    model[key],
  );
for (const [key, label] of Object.entries(groups)) {
  const group = document.createElement("fieldset"),
    legend = document.createElement("legend"),
    list = document.createElement("div");
  list.id = key;
  legend.textContent = label;
  group.append(legend, list);
  model[key].forEach((row) => record(list, key, row));
  group.append(
    button("Tambah entri", () => {
      record(list, key, {});
      list.lastElementChild.querySelector("input").focus();
    }),
  );
  document.querySelector("#groups").append(group);
}
function values(node) {
  return Object.fromEntries(
    [...node.querySelectorAll("[data-key]")].map((el) => [
      el.dataset.key,
      el.type === "number" ? el.valueAsNumber : el.value.trim(),
    ]),
  );
}
function collect() {
  const data = values(document.querySelector("#identity"));
  for (const key of Object.keys(groups))
    data[key] = [...document.getElementById(key).children].map(
      values,
    );
  return data;
}
document.querySelector("#save").onclick = () => {
  if (!form.reportValidity()) return;
  try {
    localStorage.setItem(draftKey, JSON.stringify(collect()));
    statusBox.textContent = "Draf tersimpan di peramban ini.";
  } catch {
    statusBox.textContent =
      "Penyimpanan peramban tidak tersedia. Unduh content.js untuk menyimpan.";
  }
};
form.onsubmit = (e) => {
  e.preventDefault();
  const blob = new Blob([formatKonten(collect())], {
    type: "text/javascript;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "content.js";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  statusBox.textContent =
    "Berkas siap. Ganti content.js di folder situs atau GitHub untuk menerapkan perubahan.";
};
