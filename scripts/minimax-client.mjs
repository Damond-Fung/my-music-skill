import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_BASE_URL = "https://api.minimaxi.com/v1";

function normalizeBaseUrl(baseUrl) {
  return (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function getApiKey() {
  const apiKey = process.env.MINIMAX_API_KEY;
  if (!apiKey) {
    throw new Error("Missing MINIMAX_API_KEY environment variable.");
  }
  return apiKey;
}

async function requestJson(apiPath, payload, baseUrl) {
  const response = await fetch(`${normalizeBaseUrl(baseUrl)}${apiPath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const raw = await response.text();
  let data;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { raw };
  }

  if (!response.ok) {
    const message = data?.base_resp?.status_msg || data?.message || response.statusText;
    throw new Error(`MiniMax API ${response.status}: ${message}`);
  }

  return data;
}

export async function readTextInput(value, filePath) {
  if (filePath) {
    return readFile(filePath, "utf8");
  }
  return value;
}

function nowStamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function sanitizeSegment(value, fallback) {
  return String(value || fallback || "result")
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || fallback || "result";
}

function extractAudioUrl(response) {
  const candidates = [
    response?.data?.audio,
    response?.data?.audio_url,
    response?.data?.url,
    response?.audio,
    response?.audio_url,
    response?.url,
    response?.result?.data?.audio,
    response?.result?.data?.audio_url,
  ];

  return candidates.find((value) => typeof value === "string" && /^https?:\/\//i.test(value));
}

function inferExtension(audioUrl, fallbackFormat = "mp3") {
  if (!audioUrl) return fallbackFormat;
  try {
    const url = new URL(audioUrl);
    const ext = path.extname(url.pathname).replace(/^\./, "");
    return ext || fallbackFormat;
  } catch {
    return fallbackFormat;
  }
}

async function downloadToFile(audioUrl, filePath) {
  const response = await fetch(audioUrl);
  if (!response.ok) {
    throw new Error(`Audio download failed: ${response.status} ${response.statusText}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(filePath, buffer);
}

function buildMusicSummary(response, options, extra = {}) {
  const audioUrl = extractAudioUrl(response);
  return {
    command: extra.command || "generate",
    model: options.model || "music-2.6",
    traceId: response?.trace_id || null,
    status: response?.data?.status ?? null,
    statusCode: response?.base_resp?.status_code ?? null,
    statusMsg: response?.base_resp?.status_msg ?? null,
    audioUrl,
    musicDurationMs: response?.extra_info?.music_duration ?? null,
    sampleRate: response?.extra_info?.music_sample_rate ?? options.sampleRate ?? 44100,
    bitrate: response?.extra_info?.bitrate ?? options.bitrate ?? 256000,
    channelCount: response?.extra_info?.music_channel ?? null,
    outputFormat: options.outputFormat || "url",
    outputFile: null,
    metadataFile: null,
    downloaded: false,
  };
}

function buildLyricsSummary(response, options, extra = {}) {
  const lyrics = response?.data?.lyrics || response?.lyrics || null;
  const styleTags = response?.data?.style_tags || response?.style_tags || null;
  const songTitle = response?.data?.song_title || response?.song_title || null;

  return {
    command: extra.command || "lyrics",
    mode: options.mode || "write_full_song",
    traceId: response?.trace_id || null,
    statusCode: response?.base_resp?.status_code ?? null,
    statusMsg: response?.base_resp?.status_msg ?? null,
    songTitle,
    styleTags,
    lyricsLength: typeof lyrics === "string" ? lyrics.length : null,
  };
}

async function maybePersistMusicArtifacts(response, options, summary) {
  const outputFormat = options.outputFormat || "url";
  const shouldDownload = options.download !== false && outputFormat === "url";
  const audioUrl = summary.audioUrl;

  if (!audioUrl || !shouldDownload) {
    return summary;
  }

  const outputDir = path.resolve(options.outputDir || "out");
  await mkdir(outputDir, { recursive: true });

  const ext = inferExtension(audioUrl, options.format || "mp3");
  const baseName = [
    sanitizeSegment(summary.command, "music"),
    sanitizeSegment(summary.model, "model"),
    nowStamp(),
  ].join("-");
  const audioPath = path.join(outputDir, `${baseName}.${ext}`);
  const metadataPath = path.join(outputDir, `${baseName}.json`);

  await downloadToFile(audioUrl, audioPath);
  await writeFile(
    metadataPath,
    JSON.stringify(
      {
        summary: {
          ...summary,
          outputFile: audioPath,
          metadataFile: metadataPath,
          downloaded: true,
        },
        response,
      },
      null,
      2
    ),
    "utf8"
  );

  return {
    ...summary,
    outputFile: audioPath,
    metadataFile: metadataPath,
    downloaded: true,
  };
}

async function finalizeMusicResult(response, options, extra = {}) {
  const summary = await maybePersistMusicArtifacts(response, options, buildMusicSummary(response, options, extra));
  return {
    summary,
    response,
  };
}

function finalizeLyricsResult(response, options, extra = {}) {
  return {
    summary: buildLyricsSummary(response, options, extra),
    response,
  };
}

export async function generateMusic(options) {
  const lyrics = await readTextInput(options.lyrics, options.lyricsFile);
  const payload = {
    model: options.model || "music-2.6",
    prompt: options.prompt,
    audio_setting: {
      sample_rate: Number(options.sampleRate || 44100),
      bitrate: Number(options.bitrate || 256000),
      format: options.format || "mp3",
    },
    output_format: options.outputFormat || "url",
  };

  if (lyrics) payload.lyrics = lyrics;
  if (options.instrumental !== undefined) payload.is_instrumental = options.instrumental;
  if (options.optimizeLyrics !== undefined) payload.lyrics_optimizer = options.optimizeLyrics;
  if (options.stream !== undefined) payload.stream = options.stream;
  if (options.coverFeatureId) payload.cover_feature_id = options.coverFeatureId;

  const response = await requestJson("/music_generation", payload, options.baseUrl);
  return finalizeMusicResult(response, options, { command: options.command || "generate" });
}

export async function generateLyrics(options) {
  const lyrics = await readTextInput(options.lyrics, options.lyricsFile);
  const payload = {
    mode: options.mode || "write_full_song",
    prompt: options.prompt,
  };

  if (lyrics) payload.lyrics = lyrics;

  const response = await requestJson("/lyrics_generation", payload, options.baseUrl);
  return finalizeLyricsResult(response, options, { command: "lyrics" });
}

export async function rewriteLyrics(options) {
  return generateLyrics({
    ...options,
    mode: options.mode || "rewrite_section",
  });
}

export async function preprocessCover(options) {
  const payload = {};
  if (options.audioUrl) payload.audio_url = options.audioUrl;
  if (options.audioBase64) payload.audio_base64 = options.audioBase64;

  if (!payload.audio_url && !payload.audio_base64) {
    throw new Error("cover requires --audio-url or --audio-base64, unless --cover-feature-id is provided.");
  }

  return requestJson("/music_cover_preprocess", payload, options.baseUrl);
}

export async function generateCover(options) {
  let coverFeatureId = options.coverFeatureId;
  let preprocess;

  if (!coverFeatureId) {
    preprocess = await preprocessCover(options);
    coverFeatureId = preprocess?.data?.cover_feature_id;
  }

  if (!coverFeatureId) {
    throw new Error("MiniMax did not return cover_feature_id.");
  }

  const result = await generateMusic({
    ...options,
    command: "cover",
    model: options.model || "music-cover",
    coverFeatureId,
  });

  if (!preprocess) {
    return {
      ...result,
      summary: {
        ...result.summary,
        command: "cover",
      },
    };
  }

  return {
    summary: {
      ...result.summary,
      command: "cover",
      coverFeatureId,
    },
    preprocess,
    response: result.response,
  };
}
