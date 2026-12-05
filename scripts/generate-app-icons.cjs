const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, nativeImage } = require("electron");

const root = path.resolve(__dirname, "..");
const sourcePath = path.join(root, "assets", "Mondao_Navigationspfeil_Violett.png");
const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
const rotationDegrees = 25;

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const sourceUrl = "data:image/png;base64," + fs.readFileSync(sourcePath).toString("base64");
  const window = new BrowserWindow({
    show: false,
    width: 1000,
    height: 700,
    backgroundColor: "#00000000",
    transparent: true,
    webPreferences: { offscreen: true }
  });
  await window.loadURL("about:blank");
  const rotatedUrl = await window.webContents.executeJavaScript(`
    (async () => {
      const source = new Image();
      source.src = ${JSON.stringify(sourceUrl)};
      await source.decode();
      if (source.naturalWidth !== source.naturalHeight || source.naturalWidth < 256) {
        throw new Error("Expected a square source PNG of at least 256 pixels");
      }

      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = source.naturalWidth;
      const context = canvas.getContext("2d");
      const center = canvas.width / 2;
      context.imageSmoothingQuality = "high";
      context.translate(center, center);
      context.rotate(${rotationDegrees} * Math.PI / 180);
      context.drawImage(source, -center, -center);

      // Center the visible artwork after rotating it in the transparent square.
      const { width, height } = canvas;
      const pixels = context.getImageData(0, 0, width, height);
      let left = width;
      let top = height;
      let right = -1;
      let bottom = -1;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (pixels.data[(y * width + x) * 4 + 3] === 0) continue;
          left = Math.min(left, x);
          top = Math.min(top, y);
          right = Math.max(right, x);
          bottom = Math.max(bottom, y);
        }
      }
      if (right < 0 || left === 0 || top === 0 || right === width - 1 || bottom === height - 1) {
        throw new Error("Expected the rotated artwork to fit inside the transparent canvas");
      }
      context.resetTransform();
      context.clearRect(0, 0, width, height);
      context.putImageData(pixels, Math.round((width - 1 - left - right) / 2), Math.round((height - 1 - top - bottom) / 2));
      return canvas.toDataURL("image/png");
    })()
  `);
  const rotatedIcon = nativeImage.createFromDataURL(rotatedUrl);

  // The ICO embeds the same PNGs, including Windows fractional-DPI sizes.
  const images = [];
  for (const size of sizes) {
    const png = rotatedIcon.resize({ width: size, height: size, quality: "best" }).toPNG();
    images.push(png);
    fs.writeFileSync(path.join(root, "browser-extension", "icons", "deskpilot-" + size + ".png"), png);
  }
  const header = Buffer.alloc(6 + sizes.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((size, i) => {
    const p = 6 + i * 16;
    header[p] = size === 256 ? 0 : size;
    header[p + 1] = header[p];
    header.writeUInt16LE(1, p + 4);
    header.writeUInt16LE(32, p + 6);
    header.writeUInt32LE(images[i].length, p + 8);
    header.writeUInt32LE(offset, p + 12);
    offset += images[i].length;
  });
  fs.writeFileSync(path.join(root, "assets", "deskpilot.ico"), Buffer.concat([header, ...images]));
  const rows = ["#f0f3f6", "#202327"].map(background =>
    '<section style="background:' + background + ';color:' + (background === "#202327" ? "#dae4ed" : "#273d51") + '">' +
    sizes.map((size, i) => '<div><img width="' + size + '" height="' + size +
      '" src="data:image/png;base64,' + images[i].toString("base64") + '"><span>' + size + ' px</span></div>').join("") + '</section>').join("");
  window.setContentSize(1000, 700);
  await window.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(
    '<style>body{margin:0;font:13px system-ui}section{height:350px;display:flex;align-items:center;justify-content:space-evenly}div{display:flex;align-items:center;flex-direction:column;gap:20px}img{object-fit:contain}</style>' + rows));
  await new Promise(resolve => setTimeout(resolve, 150));
  fs.writeFileSync(path.join(root, "assets", "deskpilot-icon-sizes.png"), (await window.webContents.capturePage()).toPNG());
  console.log("Generated PNGs, Windows ICO and light/dark preview.");
  window.destroy();
  app.quit();
}).catch(error => { console.error(error); app.exit(1); });

