import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const packageJson = JSON.parse(fs.readFileSync(path.join(projectRoot, "package.json"), "utf-8"));
const packageLock = JSON.parse(fs.readFileSync(path.join(projectRoot, "package-lock.json"), "utf-8"));
const preloadSource = fs.readFileSync(path.join(projectRoot, "src", "preload", "index.cts"), "utf-8");
const rendererShellSource = fs.readFileSync(path.join(projectRoot, "src", "renderer", "shell.tsx"), "utf-8");
const signedScriptPath = path.join(projectRoot, "scripts", "package-windows-signed.ps1");
const installerPath = path.join(projectRoot, "dist-installer", `DeskPilot-Setup-${packageJson.version}.exe`);
const updateMetadataPath = path.join(projectRoot, "dist-installer", "latest.yml");
const unpackedExecutablePath = path.join(projectRoot, "dist-installer", "win-unpacked", "DeskPilot.exe");
const packagedMainPath = path.join(projectRoot, "dist-electron", "main", "index.js");

assert(packageJson.engines?.node === ">=22.12.0", "Expected installer tooling to declare its supported Node runtime");
assert(packageJson.version === "1.1.0", "Expected the BrowserPilot feature installer to use version 1.1.0");
assert(packageLock.version === packageJson.version, "Expected package-lock version to match package.json");
assert(packageLock.packages?.[""]?.version === packageJson.version, "Expected root package-lock version to match package.json");
assert(
  preloadSource.includes(`version: "${packageJson.version}"`),
  "Expected the preload-reported app version to match package.json"
);
assert(
  rendererShellSource.includes(`window.deskPilot?.version ?? "${packageJson.version}"`),
  "Expected the renderer fallback version to match package.json"
);
assert(packageJson.scripts?.["package:windows"]?.includes("electron-builder --win nsis"), "Expected an NSIS installer command");
assert(packageJson.scripts?.["package:windows:signed"]?.includes("package-windows-signed.ps1"), "Expected a guarded signing command");
assert(packageJson.build?.win?.target === "nsis", "Expected Windows installer target to be NSIS");
assert(packageJson.build?.win?.icon === "assets/deskpilot.ico", "Expected the Windows executable to use the DeskPilot icon");
assert(packageJson.build?.nsis?.installerIcon === packageJson.build.win.icon, "Expected the installer to use the app icon");
assert(packageJson.build?.nsis?.uninstallerIcon === packageJson.build.win.icon, "Expected the uninstaller to use the app icon");
assert(packageJson.build?.directories?.output === "dist-installer", "Expected installer output to stay isolated");
assert(packageJson.build?.npmRebuild === false, "Expected installer not to rebuild absent native dependencies");
const windowsIconPath = path.join(projectRoot, "assets", "deskpilot.ico");
assert(fs.existsSync(windowsIconPath), "Expected the DeskPilot Windows icon asset to exist");
const windowsIcon = fs.readFileSync(windowsIconPath);
assert(windowsIcon.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0])), "Expected a valid ICO header");
const expectedSizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
assert(windowsIcon.readUInt16LE(4) === expectedSizes.length, "Expected all supported Windows icon sizes");
for (const [index, size] of expectedSizes.entries()) {
  const entry = 6 + index * 16;
  assert((windowsIcon[entry] || 256) === size && (windowsIcon[entry + 1] || 256) === size, `Expected a square ${size}px ICO entry`);
  const length = windowsIcon.readUInt32LE(entry + 8);
  const start = windowsIcon.readUInt32LE(entry + 12);
  const png = fs.readFileSync(path.join(projectRoot, "browser-extension", "icons", `deskpilot-${size}.png`));
  assert(png.readUInt32BE(16) === size && png.readUInt32BE(20) === size, `Expected a square ${size}px PNG`);
  assert(windowsIcon.subarray(start, start + length).equals(png), `Expected the ICO to embed the ${size}px PNG`);
}
assert(fs.existsSync(signedScriptPath), "Expected signing guard script to exist");

const signedScript = fs.readFileSync(signedScriptPath, "utf-8");
assert(signedScript.includes("CSC_LINK"), "Expected signed packaging to require a certificate source");
assert(signedScript.includes("CSC_KEY_PASSWORD"), "Expected signed packaging to require the certificate password");
assert(signedScript.includes("exit 1"), "Expected signed packaging to fail closed without credentials");

if (fs.existsSync(installerPath)) {
  assert(fs.statSync(installerPath).size > 1_000_000, "Expected generated installer to contain the application payload");
  assert(fs.existsSync(unpackedExecutablePath), "Expected installer build to produce an unpacked executable for smoke inspection");
  assert(fs.existsSync(updateMetadataPath), "Expected installer build to produce update metadata");
  const updateMetadata = fs.readFileSync(updateMetadataPath, "utf-8");
  assert(updateMetadata.includes(`version: ${packageJson.version}`), "Expected update metadata version to match package.json");
  assert(
    updateMetadata.includes(`DeskPilot-Setup-${packageJson.version}.exe`),
    "Expected update metadata artifact name to match package.json"
  );
}

if (fs.existsSync(packagedMainPath)) {
  const packagedMain = fs.readFileSync(packagedMainPath, "utf-8");
  assert(packagedMain.includes("app.isPackaged") && packagedMain.includes('profile: "productive"'), "Expected installed app to default to Productive data");
}

console.log(JSON.stringify({ target: "nsis", output: packageJson.build.directories.output, signing: "guarded" }, null, 2));

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}
