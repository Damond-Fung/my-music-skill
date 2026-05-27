#!/usr/bin/env node

import {
  generateCover,
  generateLyrics,
  generateMusic,
  rewriteLyrics,
} from "./minimax-client.mjs";

function printHelp() {
  console.log(`my-music-cli

Usage:
  node ./scripts/my-music-cli.mjs <command> [options]

Commands:
  generate   Generate a song or instrumental with /music_generation
  lyrics     Generate or continue lyrics with /lyrics_generation
  rewrite    Rewrite a lyrics section with /lyrics_generation
  cover      Preprocess reference audio and generate a cover-style result

Common options:
  --base-url <url>           Default: https://api.minimaxi.com/v1
  --prompt <text>            Style or lyrics prompt
  --lyrics <text>            Inline lyrics text
  --lyrics-file <path>       Read lyrics text from file
  --download <bool>          Default: true for output_format=url
  --output-dir <path>        Default: ./out
  --raw                      Print full response envelope instead of summary only

Generate options:
  --model <name>             Default: music-2.6
  --instrumental             Set is_instrumental=true
  --optimize-lyrics          Set lyrics_optimizer=true
  --sample-rate <n>          Default: 44100
  --bitrate <n>              Default: 256000
  --format <name>            Default: mp3
  --output-format <name>     Default: url

Lyrics options:
  --mode <name>              e.g. write_full_song, extend_lyrics, rewrite_section

Cover options:
  --audio-url <url>          Reference audio URL
  --audio-base64 <text>      Reference audio in base64
  --cover-feature-id <id>    Skip preprocess and use existing feature id

Examples:
  node ./scripts/my-music-cli.mjs generate --prompt "Mandopop, uplifting" --lyrics-file ./lyrics.txt
  node ./scripts/my-music-cli.mjs generate --prompt "Lo-fi, calm, study BGM" --instrumental
  node ./scripts/my-music-cli.mjs lyrics --mode write_full_song --prompt "写一首关于重新出发的歌"
  node ./scripts/my-music-cli.mjs rewrite --prompt "把副歌改得更上口" --lyrics "[Chorus]\\n..."
  node ./scripts/my-music-cli.mjs cover --audio-url "https://example.com/song.mp3" --lyrics-file ./lyrics.txt
`);
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (!token.startsWith("--")) continue;

    const key = token.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    const next = rest[index + 1];

    if (!next || next.startsWith("--")) {
      options[key] = true;
      continue;
    }

    options[key] = next;
    index += 1;
  }

  return { command, options };
}

function toBoolean(value) {
  if (typeof value === "boolean") return value;
  if (value === undefined) return undefined;
  if (typeof value !== "string") return Boolean(value);

  const normalized = value.toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return true;
}

function normalizeCommonOptions(options) {
  return {
    ...options,
    download: toBoolean(options.download),
    instrumental: toBoolean(options.instrumental),
    optimizeLyrics: toBoolean(options.optimizeLyrics),
    raw: toBoolean(options.raw),
    stream: toBoolean(options.stream),
  };
}

function validateGenerate(options) {
  if (!options.prompt) {
    throw new Error("generate requires --prompt.");
  }
  if (!options.lyrics && !options.lyricsFile && !options.instrumental && !options.optimizeLyrics) {
    throw new Error("generate requires --lyrics/--lyrics-file, or use --instrumental, or use --optimize-lyrics.");
  }
}

function validateLyrics(command, options) {
  if (!options.prompt) {
    throw new Error(`${command} requires --prompt.`);
  }
  if (command === "rewrite" && !options.lyrics && !options.lyricsFile) {
    throw new Error("rewrite requires --lyrics or --lyrics-file.");
  }
}

function validateCover(options) {
  if (!options.coverFeatureId && !options.audioUrl && !options.audioBase64) {
    throw new Error("cover requires --audio-url, --audio-base64, or --cover-feature-id.");
  }
  if (!options.lyrics && !options.lyricsFile) {
    throw new Error("cover requires --lyrics or --lyrics-file.");
  }
}

async function runCommand(command, options) {
  switch (command) {
    case "generate":
      validateGenerate(options);
      return generateMusic(options);
    case "lyrics":
      validateLyrics(command, options);
      return generateLyrics(options);
    case "rewrite":
      validateLyrics(command, options);
      return rewriteLyrics(options);
    case "cover":
      validateCover(options);
      return generateCover(options);
    default:
      printHelp();
      if (!command || command === "--help" || command === "-h") return null;
      throw new Error(`Unknown command: ${command}`);
  }
}

async function main(argv = process.argv.slice(2)) {
  const { command, options } = parseArgs(argv);

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const normalizedOptions = normalizeCommonOptions(options);
  const result = await runCommand(command, normalizedOptions);
  if (result !== null) {
    const output = normalizedOptions.raw ? result : result.summary ?? result;
    console.log(JSON.stringify(output, null, 2));
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
