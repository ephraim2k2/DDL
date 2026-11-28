import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const nextConfig = fs.readFileSync(path.join(root, "next.config.ts"), "utf8");
const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
const proxy = fs.readFileSync(path.join(root, "src/proxy.ts"), "utf8");

if (proxy.includes("'strict-dynamic'") && proxy.includes("'nonce-")) {
  assert.ok(
    !/cacheComponents\s*:\s*true/.test(nextConfig),
    "cacheComponents: true in next.config.ts strips CSP nonces from static PPR shells."
  );
  assert.ok(
    /await\s+connection\s*\(\s*\)/.test(layout),
    "RootLayout in src/app/layout.tsx must call await connection() so Next.js attaches per-request CSP nonces."
  );
  assert.ok(
    proxy.includes("x-nonce") && proxy.includes("Content-Security-Policy"),
    "src/proxy.ts must set both x-nonce and Content-Security-Policy headers."
  );
}

console.log("CSP nonce configuration check passed.");
