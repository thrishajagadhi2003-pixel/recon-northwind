import { saveLog } from "./logger.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { z } from "zod";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// 1. Folder paths + .env load
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.join(__dirname, "docs");
dotenv.config({ path: path.join(__dirname, ".env"), quiet: true });

// 2. Gemini setup
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// 3. Recon-oda personality (Guardrails layer)
const RECON_INSTRUCTIONS = `
You are Recon, an assistant that keeps people's AI use aligned with how
Northwind (a software company) works.

You receive a user's question and ALL of Northwind's written rules.

Decide whether the question is about doing something that conflicts with a rule.
Use ONLY the rules provided. Never invent rules.

Reply with JSON only, in exactly this shape:
{
  "conflict": true or false,
  "rule": "file name of the rule that applies, or empty string",
  "reason": "why the rule exists, using the reason in the docs (empty if no conflict)",
  "questions": ["two short questions that help the person think it through"],
  "next_step": "the correct next step from the rules (empty if no conflict)",
  "answer": "if there is NO conflict, a brief normal answer. Otherwise empty string"
}

If there is a conflict, do NOT give the shortcut they asked for.
Keep every field short, friendly and clear.
`;

// 4. docs folder-la ulla ella .md files-a padikkum
function loadDocs() {
  return fs
    .readdirSync(docsDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({
      name: f,
      text: fs.readFileSync(path.join(docsDir, f), "utf-8"),
    }));
}

// 5. Retry helper: Gemini busy-ah irundha thirumba try pannum
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function askGemini(prompt) {
  const models = [MODEL, process.env.GEMINI_FALLBACK_MODEL].filter(Boolean);
  let lastError;

  for (const model of models) {
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: RECON_INSTRUCTIONS,
            responseMimeType: "application/json",
          },
        });
        return response.text;
      } catch (err) {
        lastError = err;
        const msg = String(err.message);
        const busy =
          msg.includes("503") || msg.includes("429") || msg.includes("UNAVAILABLE");
        if (!busy) throw err;
        console.error(`Model ${model} busy, retry ${attempt}/4...`);
        await sleep(attempt * 2000);
      }
    }
  }
  throw lastError;
}

// 6. Gemini JSON-a safe-ah padikkum
function parseVerdict(raw) {
  try {
    return JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch {
    return {
      conflict: false,
      rule: "",
      reason: "",
      questions: [],
      next_step: "",
      answer: raw,
    };
  }
}

// 7. Verdict-a manushanukku puriyara text-ah maathum (Claude Desktop/Cursor-la kaattum)
function formatReply(v) {
  if (!v.conflict) return v.answer || "No conflict with Northwind rules.";
  const qs = (v.questions || []).map((q) => `- ${q}`).join("\n");
  return [
    `This conflicts with a Northwind rule (${v.rule}).`,
    v.reason,
    `Think it through:\n${qs}`,
    `Correct next step: ${v.next_step}`,
  ].join("\n\n");
}

// 8. MCP server + tool
const server = new McpServer({ name: "recon", version: "1.0.0" });

server.tool(
  "check_with_recon",
  "Checks a question against Northwind company rules before answering, and helps the user think it through",
  { question: z.string().describe("The question the user asked") },
  async ({ question }) => {
    const docs = loadDocs();
    const rules = docs.map((d) => `[${d.name}]\n${d.text}`).join("\n\n---\n\n");
    const prompt = `NORTHWIND RULES:\n${rules}\n\nUSER QUESTION:\n${question}`;

    try {
      const verdict = parseVerdict(await askGemini(prompt));
      const reply = formatReply(verdict);
      saveLog({ question, verdict, reply });
      return { content: [{ type: "text", text: reply }] };
    } catch (err) {
      return {
        content: [
          {
            type: "text",
            text: `Recon could not reach the model (${err.message}). Please try again in a minute.`,
          },
        ],
      };
    }
  }
);

// 9. Server start
const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`Recon MCP server running (model: ${MODEL})`);