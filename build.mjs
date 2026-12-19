import {
  readFileSync,
  writeFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { Resvg } from "@resvg/resvg-js";
import { join } from "node:path";
const read = (file) => readFileSync(file, "utf8");
const output = process.env.TALLY_OUT || "dist";
// The Pages workflow number increments on each publication, including manual releases.
const base = JSON.parse(read("package.json")).version;
const release =
  process.env.TALLY_VERSION ||
  (process.env.GITHUB_RUN_NUMBER
    ? base.replace(/\d+$/, process.env.GITHUB_RUN_NUMBER)
    : base);
if (!/^\d+\.\d+\.\d+$/.test(release)) throw Error("Invalid release number");
mkdirSync(output, { recursive: true });
cpSync("site", output, { recursive: true });
const mark = read("site/icons/mark.svg");
for (const [name, size, padding] of [
  ["192", 192, 11],
  ["512", 512, 11],
  ["maskable", 512, 19],
  ["apple", 180, 11],
]) {
  const svg = mark.replace(
    "0 0 100 100",
    [-padding, -padding, 100 + 2 * padding, 100 + 2 * padding].join(" "),
  );
  const png = new Resvg(svg, {
    background: "#fffbf5",
    fitTo: { mode: "width", value: size },
  })
    .render()
    .asPng();
  writeFileSync(join(output, "icons", name + ".png"), png);
}
const files = readdirSync(output, {
  recursive: true,
  withFileTypes: true,
}).filter((f) => f.isFile() && !["sw.js", "version.json"].includes(f.name));
const hash = createHash("sha256").update(release);
const assets = files.map((f) => {
  const path = join(f.parentPath, f.name);
  const url = "./" + path.slice(join(output, "/").length).replaceAll("\\", "/");
  hash.update(url).update(readFileSync(path));
  return url;
});
const worker = read("worker.js");
const build = hash.update(worker).digest("hex").slice(0, 16);
const htmlSource = read("site/index.html").replace(
  "<html ",
  `<html data-version="${release}" data-build="${build}" `,
);
writeFileSync(join(output, "index.html"), htmlSource);
writeFileSync(
  join(output, "version.json"),
  JSON.stringify({ version: release, build }),
);
assets.push("./version.json");
writeFileSync(
  join(output, "sw.js"),
  'const version="' +
    build +
    '";\nconst assets=' +
    JSON.stringify(assets) +
    ";\n" +
    worker,
);
if (!process.env.TALLY_OUT) {
  const embed = (path) =>
    "data:" +
    (path.endsWith("woff2") ? "font/woff2" : "image/svg+xml") +
    ";base64," +
    readFileSync(join("site", path)).toString("base64");
  const css = read("site/style.css").replace(
    /url\((.*?)\)/g,
    (_, path) => "url(" + embed(path) + ")",
  );
  const js =
    read("site/badge-art.js") +
    "\n" +
    read("site/milestones.js") +
    "\n" +
    read("site/app.js")
      .replaceAll("./stork.svg", embed("stork.svg"))
      .replace(
        "./${type}.svg",
        '${type==="girl"?"' +
          embed("girl.svg") +
          '":"' +
          embed("boy.svg") +
          '"}',
      );
  const html = htmlSource
    .replace("<html ", "<html data-preview ")
    .replace(/<link .*?>/g, "")
    .replace('<script src="./badge-art.js" defer></script>', "")
    .replace('<script src="./milestones.js" defer></script>', "")
    .replace(
      /<script src="\.\/(?:backup-store|drive-[\w-]+)\.js" defer><\/script>/g,
      "",
    )
    .replace("./icons/mark.svg", embed("icons/mark.svg"))
    .replace(
      '<script src="./app.js" defer></script>',
      () => "<style>" + css + "</style>",
    )
    .replace("</body>", () => "<script>" + js + "</script></body>");
  mkdirSync("preview", { recursive: true });
  writeFileSync("preview/Mockup.html", html);
  writeFileSync(
    "preview/LittleTally.html",
    html.replace("<html data-preview ", "<html data-portable "),
  );
}
