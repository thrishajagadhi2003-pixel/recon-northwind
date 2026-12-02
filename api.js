import http from "node:http";
import { readLog } from "./logger.js";

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");

  if (req.url === "/api/log") {
    res.end(JSON.stringify(readLog()));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "not found" }));
});

server.listen(3001, () => {
  console.log("API running on http://localhost:3001/api/log");
});