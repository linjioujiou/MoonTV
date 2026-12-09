#!/usr/bin/env node
/* 构建时从远程配置接口拉取源配置并写入 config.json
 * 支持明文 JSON 与 Base58 编码 JSON（LunaTV/MoonTV 配置分发常用格式）
 * 拉取失败不中断构建，沿用仓库内已有 config.json
 */
const fs = require('fs');
const path = require('path');

const CONFIG_URL =
  'https://raw.githubusercontent.com/hafrey1/LunaTV-config/refs/heads/main/jin18.txt';
const target = path.join(process.cwd(), 'config.json');
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function base58Decode(input) {
  let n = 0n;
  for (const ch of input) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error('非 Base58 字符: ' + ch);
    n = n * 58n + BigInt(idx);
  }
  let hex = n.toString(16);
  if (hex.length % 2 === 1) hex = '0' + hex;
  return Buffer.from(hex, 'hex').toString('utf8');
}

function parseConfig(text) {
  const t = text.trim();
  if (t.startsWith('{')) return JSON.parse(t);
  return JSON.parse(base58Decode(t));
}

(async () => {
  try {
    const res = await fetch(CONFIG_URL, {
      headers: { 'User-Agent': 'MoonTV-build' },
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const cfg = parseConfig(await res.text());
    const sites = cfg && cfg.api_site ? Object.keys(cfg.api_site) : [];
    if (!sites.length) throw new Error('配置缺少 api_site');
    fs.writeFileSync(target, JSON.stringify(cfg, null, 2) + '\n', 'utf-8');
    console.log('已从配置接口更新 config.json，源数量: ' + sites.length);
  } catch (e) {
    console.warn('拉取远程配置失败，沿用仓库内 config.json: ' + e.message);
  }
})();
