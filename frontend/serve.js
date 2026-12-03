const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const OUT_DIR = path.join(__dirname, "out");

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf"
};

const { handlePaymentApiRequest } = require("./server/paymentServer");

const server = http.createServer((req, res) => {
  // ── Intercept API Routes ──
  if (req.url && req.url.startsWith("/api/payment")) {
    return handlePaymentApiRequest(req, res);
  }

  let reqPath = req.url.split("?")[0];
  if (reqPath === "/") reqPath = "/index.html";
  else if (!path.extname(reqPath)) {
    const htmlPath = path.join(OUT_DIR, reqPath + ".html");
    const indexPath = path.join(OUT_DIR, reqPath, "index.html");
    if (fs.existsSync(htmlPath)) {
      reqPath = reqPath + ".html";
    } else if (fs.existsSync(indexPath)) {
      reqPath = path.join(reqPath, "index.html");
    } else {
      reqPath = "/index.html";
    }
  }

  const filePath = path.join(OUT_DIR, reqPath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, content) => {
    if (err) {
      fs.readFile(path.join(OUT_DIR, "index.html"), (err2, fallbackContent) => {
        if (err2) {
          res.writeHead(500);
          res.end("Server Error");
        } else {
          res.writeHead(200, { "Content-Type": "text/html" });
          res.end(fallbackContent, "utf-8");
        }
      });
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content, "utf-8");
    }
  });
});

server.listen(PORT, () => {
  console.log(`Expensy APK static server running live at http://localhost:${PORT}`);
});
