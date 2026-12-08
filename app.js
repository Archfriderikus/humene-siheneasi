const data = window.PORTAL;
const paths = {
  village:
    '<path d="M2 13 8 6l6 7M10 11l6-8 6 8M4 13v5h8m2-6v6h6v-6M2 21c4-2 6 2 10 0s6 2 10 0"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  doc: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6"/>',
  home: '<path d="m2 10 10-7 10 7M5 10v10h14V10M9 20v-7h6v7"/>',
};
function icon(el, name) {
  el.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    "</svg>";
}
function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => icon(el, el.dataset.icon));
for (const key of ["brand", "village", "region"])
  document
    .querySelectorAll("[data-" + key + "]")
    .forEach((el) => (el.textContent = data[key]));
document.title = data.brand + " · Portal Desa";
document.querySelector("h1 em").textContent = data.brand + ".";
for (const key of ["intro", "profile"])
  document.getElementById(key).textContent = data[key];
for (const [id, title, desc, symbol] of [
  ["profil", "Profil desa", "Kenali desa dan wilayahnya.", "home"],
  ["layanan", "Layanan warga", "Temukan panduan pelayanan.", "doc"],
  ["peta", "Peta desa", "Telusuri lokasi di sekitar desa.", "map"],
]) {
  const a = element("a", "");
  a.href = "#" + id;
  a.className = "card";
  const mark = element("span", "");
  mark.className = "iconbox";
  icon(mark, symbol);
  const copy = element("div", "");
  copy.append(element("h3", title), element("p", desc));
  a.append(mark, copy);
  document.querySelector("#quick").append(a);
}
function articles(id, rows) {
  const box = document.getElementById(id);
  for (const row of rows) {
    const details = element("details", "");
    details.append(
      element("summary", row.name),
      element("p", row.text),
    );
    box.append(details);
  }
  if (!rows.length)
    box.append(element("p", "Informasi belum tersedia."));
}
articles("services", data.services);
articles("news", data.news);
const point = document.querySelector("#point");
data.places.forEach((p, i) => point.add(new Option(p.name, i)));
const map = L.map("map", { scrollWheelZoom: false });
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
let marker;
function showPlace() {
  const p = data.places[Number(point.value)];
  if (!p) return;
  const { lat, lon } = p;
  document.querySelector("#placeName").textContent = p.name;
  document.querySelector("#placeInfo").textContent = p.text;
  document.querySelector("#coords").textContent =
    lat + "°, " + lon + "°";
  document.querySelector("#externalMap").href =
    "https://www.openstreetmap.org/?mlat=" +
    lat +
    "&mlon=" +
    lon +
    "#map=15/" +
    lat +
    "/" +
    lon;
  map.setView([lat, lon], 15);
  if (marker) marker.remove();
  marker = L.marker([lat, lon], { alt: p.name })
    .addTo(map)
    .bindPopup(element("strong", p.name));
}
point.onchange = showPlace;
showPlace();
const menu = document.querySelector("#menu"),
  nav = document.querySelector("#nav");
function toggle(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.onclick = () => toggle(!nav.classList.contains("open"));
nav.onclick = () => toggle(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggle(false);
    menu.focus();
  }
});
function highlight() {
  const hash = location.hash || "#beranda";
  for (const a of nav.querySelectorAll("a")) {
    if (a.hash === hash) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}
window.addEventListener("hashchange", highlight);
highlight();
