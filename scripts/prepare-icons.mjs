/**
 * Optional local script — normalizes icons to 1024×1024.
 * Not used on EAS Build. Install sharp locally: npm install --save-dev sharp
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, '..', 'assets');
const sourcePath = path.join(assetsDir, 'icon.png');

const BRAND_BG = { r: 26, g: 16, b: 48, alpha: 1 };

if (!fs.existsSync(sourcePath) || fs.statSync(sourcePath).size < 10_000) {
  console.log('prepare-icons: add assets/icon.png first');
  process.exit(0);
}

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.log(
    'prepare-icons: install sharp first — npm install --save-dev sharp',
  );
  process.exit(0);
}

const png = await sharp(sourcePath)
  .trim({ threshold: 20 })
  .resize(1024, 1024, { fit: 'contain', background: BRAND_BG })
  .flatten({ background: BRAND_BG })
  .png()
  .toBuffer();

for (const name of ['icon.png', 'adaptive-icon.png', 'splash-icon.png', 'favicon.png']) {
  fs.writeFileSync(path.join(assetsDir, name), png);
}

console.log('prepare-icons: wrote 1024×1024 icons');
