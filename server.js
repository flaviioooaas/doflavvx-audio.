import express from "express";
import { spawn } from "node:child_process";

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.AUDIO_API_KEY;

app.get("/", (req, res) => {
  res.json({
    status: "online",
    name: "DoFlavvx Audio",
    version: "1.0.0"
  });
});

app.post(
  "/convert",
  express.raw({
    type: "*/*",
    limit: "25mb"
  }),
  (req, res) => {
    if (!API_KEY || req.headers["x-api-key"] !== API_KEY) {
      return res.status(401).json({ error: "No autorizado" });
    }

    if (!req.body || !req.body.length) {
      return res.status(400).json({ error: "Audio vacío" });
    }

    const ffmpeg = spawn("ffmpeg", [
      "-i", "pipe:0",
      "-vn",
      "-codec:a", "libmp3lame",
      "-b:a", "192k",
      "-f", "mp3",
      "pipe:1"
    ]);

    const chunks = [];
    let errorOutput = "";

    ffmpeg.stdout.on("data", chunk => chunks.push(chunk));
    ffmpeg.stderr.on("data", chunk => {
      errorOutput += chunk.toString();
    });

    ffmpeg.on("error", () => {
      res.status(500).json({ error: "No se pudo iniciar FFmpeg" });
    });

    ffmpeg.on("close", code => {
      if (res.headersSent) return;

      if (code !== 0) {
        return res.status(400).json({
          error: "No se pudo convertir el audio"
        });
      }

      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="audio.mp3"'
      );

      res.send(Buffer.concat(chunks));
    });

    ffmpeg.stdin.end(req.body);
  }
);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DoFlavvx Audio activo en puerto ${PORT}`);
});
