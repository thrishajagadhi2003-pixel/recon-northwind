import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const logFile = path.join(dataDir, "recon-log.json");

export function readLog() {
  if (!fs.existsSync(logFile)) return [];
  try {
    return JSON.parse(fs.readFileSync(logFile, "utf-8"));
  } catch {
    return [];
  }
}

export function saveLog(entry) {
  fs.mkdirSync(dataDir, { recursive: true });
  const all = readLog();
  all.unshift({ id: Date.now(), time: new Date().toISOString(), ...entry });
  fs.writeFileSync(logFile, JSON.stringify(all.slice(0, 50), null, 2));
}