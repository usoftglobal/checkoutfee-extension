import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  calculateForwardFee,
  calculateReversePricing,
  compareProcessors,
  formatUsd,
} from "../src/calculator.js";
import { PROCESSORS } from "../src/data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.subarray(0, 8).equals(sig), `${filePath} must be a valid PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("CheckoutFee payment fee & reverse pricing math", () => {
  it("calculates domestic Stripe and PayPal forward fees accurately", () => {
    const stripe = PROCESSORS.find((p) => p.id === "stripe-online");
    const paypal = PROCESSORS.find((p) => p.id === "paypal-checkout");
    assert.ok(stripe && paypal);

    // $100 on Stripe: 2.9% + $0.30 = $3.20 fee, $96.80 net
    const sRes = calculateForwardFee(stripe, 100);
    assert.equal(sRes.feeAmount, 3.2);
    assert.equal(sRes.netAmount, 96.8);
    assert.equal(Number(sRes.effectiveRatePct.toFixed(2)), 3.2);

    // $100 on PayPal: 3.49% + $0.49 = $3.98 fee, $96.02 net
    const pRes = calculateForwardFee(paypal, 100);
    assert.equal(pRes.feeAmount, 3.98);
    assert.equal(pRes.netAmount, 96.02);
  });

  it("adds international card and FX conversion surcharges accurately", () => {
    const stripe = PROCESSORS.find((p) => p.id === "stripe-online");
    // $1000 * (2.9% + 1.5% + 1.0% = 5.4%) + $0.30 = $54.30
    const res = calculateForwardFee(stripe, 1000, { isInternational: true, needsFx: true });
    assert.equal(res.feeAmount, 54.3);
    assert.equal(res.netAmount, 945.7);
  });

  it("reverse-prices invoices so merchant keeps at least target net", () => {
    for (const proc of PROCESSORS) {
      for (const target of [29, 100, 499.99, 2500]) {
        const rev = calculateReversePricing(proc, target, { isInternational: true, needsFx: false });
        assert.ok(rev.netAmount >= target, `${proc.id} reverse net ${rev.netAmount} < ${target}`);
        assert.ok(rev.netAmount <= target + 0.02, `${proc.id} reverse overcharged too much`);
      }
    }
  });

  it("sorts comparison table cheapest fee first", () => {
    const rows = compareProcessors("paypal-checkout", 250, "forward");
    assert.equal(rows.length, PROCESSORS.length);
    for (let i = 1; i < rows.length; i++) {
      assert.ok(rows[i].feeAmount >= rows[i - 1].feeAmount);
    }
    assert.equal(formatUsd(1234.5), "$1,234.50");
  });
});

describe("Manifest V3 package & Chrome Web Store compliance", () => {
  it("builds valid MV3 manifest with zero permissions, crisp icons, and clean zip", () => {
    const manifest = JSON.parse(readFileSync(path.join(rootDir, "dist/manifest.json"), "utf8"));
    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.permissions, []);
    assert.equal(manifest.host_permissions, undefined);
    assert.equal(manifest.content_scripts, undefined);
    assert.equal(manifest.action.default_popup, "popup.html");

    for (const size of [16, 32, 48, 128]) {
      const iconPath = path.join(rootDir, `dist/icons/icon${size}.png`);
      assert.ok(existsSync(iconPath), `Missing icon${size}.png`);
      assert.deepEqual(readPngDimensions(iconPath), { width: size, height: size });
    }

    const html = readFileSync(path.join(rootDir, "dist/popup.html"), "utf8");
    assert.ok(!/https?:\/\/[^"']+\.js/i.test(html), "Must not load remote JS");

    const zipPath = path.join(rootDir, "release", `checkoutfee-extension-v${manifest.version}.zip`);
    assert.ok(existsSync(zipPath), `Expected zip at ${zipPath}`);
    assert.ok(statSync(zipPath).size > 2_000);

    const entries = execFileSync("unzip", ["-Z1", zipPath], { encoding: "utf8" })
      .trim()
      .split(/\r?\n/);

    for (const required of [
      "manifest.json",
      "popup.html",
      "popup.js",
      "calculator.js",
      "data.js",
      "styles.css",
      "icons/icon16.png",
      "icons/icon32.png",
      "icons/icon48.png",
      "icons/icon128.png",
    ]) {
      assert.ok(entries.includes(required), `Zip missing ${required}`);
    }
    for (const entry of entries) {
      assert.ok(!entry.startsWith(".git"), `Junk file in zip: ${entry}`);
      assert.ok(!entry.includes("node_modules"), `node_modules in zip: ${entry}`);
    }
  });
});
