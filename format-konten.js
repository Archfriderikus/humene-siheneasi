// Tulis data portal dengan satu properti per baris.
function formatKonten(data) {
  const json = JSON.stringify(data, null, 2);
  const lines = json.split("\n").map((line) => {
    const match = line.match(
      /^(\s*)("[^"]+": )("(?:\\.|[^"\\])*")(,?)$/,
    );
    if (!match || line.length <= 64) return line;

    const [, indent, key, literal, comma] = match;
    const words = JSON.parse(literal).match(/\S+\s*|\s+/gu) || [""];
    const chunks = [];
    let chunk = "";
    for (const word of words) {
      if (chunk && (chunk + word).length > 50) {
        chunks.push(chunk);
        chunk = "";
      }
      chunk += word;
    }
    chunks.push(chunk);
    const parts = chunks.map(
      (part) => indent + "  " + JSON.stringify(part),
    );
    return (
      indent + key.trimEnd() + "\n" + parts.join(" +\n") + comma
    );
  });
  return (
    "// Konten portal desa. Bisa diedit melalui editor.html.\n" +
    "window.PORTAL = " +
    lines.join("\n") +
    ";\n"
  );
}
