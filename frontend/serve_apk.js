const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const OUT = path.join(__dirname, "out");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
  ".apk": "application/vnd.android.package-archive",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

const { handlePaymentApiRequest } = require("./server/paymentServer");

const server = http.createServer((req, res) => {
  // ── Intercept API Routes ──
  if (req.url && req.url.startsWith("/api/payment")) {
    return handlePaymentApiRequest(req, res);
  }

  let urlPath = req.url.split("?")[0].split("#")[0];
  if (urlPath === "/") urlPath = "/index.html";

  let filePath = path.join(OUT, urlPath);

  // If path doesn't have an extension, try .html
  if (!path.extname(filePath)) {
    if (fs.existsSync(filePath + ".html")) {
      filePath = filePath + ".html";
    } else if (fs.existsSync(path.join(filePath, "index.html"))) {
      filePath = path.join(filePath, "index.html");
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || "application/octet-stream";

  // Check for APK files in root directory if not present in out
  if (ext === ".apk" && !fs.existsSync(filePath)) {
    const rootDir = path.join(__dirname, "..");
    const directRootPath = path.join(rootDir, path.basename(filePath));
    const fallbackApkPath = path.join(rootDir, "Expensy_v1.2.1.apk");
    const debugApkPath = path.join(rootDir, "app-debug.apk");
    
    if (fs.existsSync(directRootPath)) {
      filePath = directRootPath;
    } else if (fs.existsSync(fallbackApkPath)) {
      filePath = fallbackApkPath;
    } else if (fs.existsSync(debugApkPath)) {
      filePath = debugApkPath;
    }
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Intelligent fallback for static JS and CSS chunks to prevent chunk loading errors in browser
      if (urlPath.includes("/_next/static/")) {
        const dir = path.dirname(filePath);
        const baseName = path.basename(filePath);
        const prefix = baseName.split("-")[0];

        if (fs.existsSync(dir)) {
          const files = fs.readdirSync(dir);
          const match = files.find(f => f.startsWith(prefix) && path.extname(f) === ext) || files.find(f => path.extname(f) === ext);
          if (match) {
            const fallbackChunkPath = path.join(dir, match);
            const fallbackData = fs.readFileSync(fallbackChunkPath);
            res.writeHead(200, {
              "Content-Type": contentType,
              "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
              "Pragma": "no-cache"
            });
            return res.end(fallbackData);
          }
        }

        // Return empty JS or CSS if file not found instead of HTML
        if (ext === ".js") {
          res.writeHead(200, {
            "Content-Type": "text/javascript; charset=utf-8",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
          });
          return res.end("console.warn('Fallback chunk served for: " + urlPath + "');");
        } else if (ext === ".css") {
          res.writeHead(200, {
            "Content-Type": "text/css; charset=utf-8",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
          });
          return res.end("/* fallback css */");
        }
      }

      // Default HTML page fallback
      const fallback = fs.existsSync(path.join(OUT, "index.html")) 
        ? path.join(OUT, "index.html") 
        : path.join(OUT, "404.html");
      fs.readFile(fallback, (err2, fallbackData) => {
        if (err2) {
          res.writeHead(404, { 
            "Content-Type": "text/plain",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache"
          });
          res.end("404 Not Found");
        } else {
          res.writeHead(200, { 
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache"
          });
          res.end(fallbackData);
        }
      });
    } else {
      const headers = {
        "Content-Type": contentType,
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "Pragma": "no-cache"
      };
      // Force APK download dialog in browser
      if (ext === ".apk") {
        headers["Content-Disposition"] = `attachment; filename="${path.basename(filePath)}"`;
        headers["Content-Length"] = data.length;
      }
      res.writeHead(200, headers);
      res.end(data);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Expensy Live Server running at http://localhost:${PORT}`);
});
