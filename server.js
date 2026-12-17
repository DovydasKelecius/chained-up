const http = require("node:http");
const fs = require("node:fs");
const { Contract } = require("ethers");
const { provider, ready } = require("./rpc");
const { address, abi } = require("./build/market.json");
const market = new Contract(address, abi, provider);

// Only these public files are served. Signatures and transactions stay in MetaMask.
const files = new Map([
  ["/", ["public/index.html", "text/html"]],
  ["/mark.svg", ["public/mark.svg", "image/svg+xml"]],
  ["/style.css", ["public/style.css", "text/css"]],
  ["/app.js", ["public/app.js", "text/javascript"]],
  ["/art.js", ["public/art.js", "text/javascript"]],
  ["/ethers.js", ["node_modules/ethers/dist/ethers.min.js", "text/javascript"]],
  ["/market.json", ["build/market.json", "application/json"]]
]);

http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  try {
    if (files.has(req.url)) {
      const [path, type] = files.get(req.url);
      const data = await fs.promises.readFile(path);
      res.writeHead(200, { "Content-Type": type + "; charset=utf-8" }).end(data);
      return;
    }
    if (req.url === "/health" || req.url === "/packs") {
      await ready();
      const packs = await market.getAllPacks();
      const data = packs.map(p => p.toObject());
      res.writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify(req.url === "/health" ? { address, count: packs.length } : data,
          (_, value) => typeof value === "bigint" ? value.toString() : value));
      return;
    }
    res.writeHead(404).end();
  } catch (error) {
    console.error(error.shortMessage || error.message);
    res.writeHead(503).end("Cannot read the local market");
  }
}).listen(3000, process.env.WEB_HOST || "127.0.0.1", () => console.log("RangeShelf listening on 3000"));
