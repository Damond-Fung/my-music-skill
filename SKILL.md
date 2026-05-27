---
name: "my-music-skill"
displayName: "My Music (MiniMax)"
allowed-tools: Bash(node *)
description: >
  Generate AI songs, instrumentals, lyrics, and cover-style music with MiniMax via bundled local scripts.
  Invoke when the user asks to write a song, make BGM, generate lyrics, rewrite sections, create AI covers,
  or iterate from cheap drafts to polished final music.
homepage: "https://platform.minimaxi.com"
license: "MIT"
---

# My Music - Complete Song And Instrumental Generation

Generate full AI songs, instrumentals, lyrics, and cover-style music with the MiniMax Music API through the bundled local CLI at `scripts/my-music-cli.mjs`. This skill routes requests across four workflows: `generate`, `lyrics`, `cover`, and `rewrite`.

**Quick Start**
- CLI entry: `node ./scripts/my-music-cli.mjs`
- API base: `https://api.minimaxi.com/v1` (China) or `https://api.minimax.io/v1` (Global)
- Auth: `MINIMAX_API_KEY` environment variable
- Output: when `output_format=url`, the CLI downloads audio into `./out/` and saves matching metadata `.json`

**When to invoke this skill**
- "write a song" / "compose a melody" / "create theme music"
- "make background music" / "generate instrumental" / "BGM for video"
- "write song lyrics" / "continue this verse" / "make a chorus"
- "rewrite the chorus" / "fix this section" / "make it more upbeat"
- "AI cover" / "cover this song in a different style" / "remix"
- "create music for my brand" / "jingle generation"
- "multilingual song" / "MiniMax music" / "AI music"

## Setup

Set the API key first.

### PowerShell

```powershell
$env:MINIMAX_API_KEY="your_key_here"
node .\scripts\my-music-cli.mjs --help
```

### Bash

```bash
export MINIMAX_API_KEY="your_key_here"
node ./scripts/my-music-cli.mjs --help
```

MiniMax official docs note that `output_format=url` URLs expire after 24 hours, so the bundled CLI downloads them locally immediately.

## Quick Model Guide

- `music-2.6`: newest default; polished final songs; about `$0.15/call`
- `music-2.5+`: richer instrumentation and premium arrangements; about `$0.15/call`
- `music-2.5`: balanced quality and control; about `$0.15/call`
- `music-2.0`: cheaper draft generation and fast iteration; about `$0.05/call`
- `music-1.5`: lowest-cost rough ideation; about `$0.05/call`

### Pick For / Avoid For

**Pick `music-2.6` for**
- polished final songs
- commercial demos
- stronger default vocals
- when the user does not want to choose a model

**Avoid `music-2.6` for**
- very high-volume draft generation
- cheapest-possible batch ideation

**Pick `music-2.0` or `music-1.5` for**
- fast rough drafts
- prompt exploration
- cheap iterations before finalizing with `music-2.6`

**Avoid `music-2.0` or `music-1.5` for**
- premium final release candidates
- users explicitly asking for best available quality

## Prompting Rules

### Style Prompt Formula

Build the `prompt` from these parts when possible:

`[genre/style], [era/reference], [mood], [vocal type], [tempo/BPM], [instruments], [production], [atmosphere]`

Example:

`Mandopop, modern radio pop, uplifting, female vocal, 118 BPM, piano and bright synth, polished commercial mix, youthful city-night atmosphere`

### Lyrics Structure

MiniMax works best with structured lyrics. Use these section markers when useful:

`[Intro] [Verse] [Pre Chorus] [Chorus] [Post Chorus] [Bridge] [Interlude] [Outro] [Transition] [Break] [Hook] [Build Up] [Inst] [Solo]`

### Routing Logic

- Route 1 `generate`: user wants a song or instrumental from scratch
- Route 2 `lyrics`: user has a theme but no finished lyrics yet
- Route 3 `cover`: user wants a cover-style result from reference audio
- Route 4 `rewrite`: user wants to rewrite or continue a section of lyrics

## Route Matrix

| User intent | Full song / full track | Partial idea / section |
|---|---|---|
| Generate new content | Route 1 `generate` | Route 2 `lyrics`, then Route 1 `generate` |
| Edit existing content | Route 3 `cover` for reference-audio-based remake | Route 4 `rewrite`, then Route 1 `generate` |

## Limitations And Recommendations

**What this skill does well**
- generates complete songs and instrumentals through one bundled CLI
- supports theme-to-lyrics-to-song workflows
- supports cover-style creation from reference audio
- keeps execution stable by wrapping HTTP calls inside `scripts/my-music-cli.mjs`
- downloads generated audio to local files and writes matching metadata for reuse

**What this skill does not do**
- no native audio inpaint endpoint
- no native audio outpaint endpoint
- no ultra-cheap multi-model router like RunComfy

**Recommended usage**
- use `music-2.0` or `music-1.5` to explore ideas cheaply
- lock the prompt and lyrics structure
- switch to `music-2.6` for the final result
- use `rewrite` for section changes, then regenerate the full song

**Avoid this skill when**
- the user explicitly needs time-range audio repair
- the user explicitly needs audio extension before or after an existing clip
- the user needs a cross-vendor router with premium and low-cost models in one catalog

---

## Route 1: Generate A Song Or Instrumental From Scratch

Use the CLI `generate` command. Prefer this for original songs, theme music, jingles, demos, and instrumental BGM.

### Minimal CLI Examples

```bash
node ./scripts/my-music-cli.mjs generate \
  --model music-2.6 \
  --prompt "Mandopop, modern radio pop, uplifting, female vocal, 118 BPM, piano and bright synth, polished commercial mix, youthful city-night atmosphere" \
  --lyrics-file ./lyrics.txt
```

```bash
node ./scripts/my-music-cli.mjs generate \
  --prompt "Lo-fi, calm, study BGM, 78 BPM, Rhodes and soft drums, warm analog texture" \
  --instrumental
```

### Variants

- No lyrics yet: add `--optimize-lyrics`
- Instrumental only: add `--instrumental`
- Faster cheaper drafts: switch model to `music-2.0` or `music-1.5`
- Final polished version: switch model to `music-2.6`
- Save to a custom folder: add `--output-dir ./out/my-project`

### Best Use Cases

- user already has lyrics
- user wants direct text-to-song generation
- user wants BGM without vocals
- user wants a quick jingle or short theme track

---

## Route 2: Theme To Lyrics To Full Song

Use this when the user has a topic or story, but not complete lyrics. First call `lyrics`, then feed the result into `generate`.

### Step A: Generate Lyrics With CLI

```bash
node ./scripts/my-music-cli.mjs lyrics \
  --mode write_full_song \
  --prompt "Write a pop song about restarting life at the seaside on a summer night"
```

### Step B: Generate Music With CLI

```bash
node ./scripts/my-music-cli.mjs generate \
  --model music-2.6 \
  --prompt "Mandopop, summer night, hopeful, warm vocal, mid tempo, guitar and synth, polished pop production, ocean breeze atmosphere" \
  --lyrics-file ./generated-lyrics.txt
```

### Best Use Cases

- user has only a theme, story, scene, or emotional direction
- user wants help writing complete lyrics first
- user wants multilingual variants by swapping lyric language while keeping the prompt stable

---

## Route 3: Cover-Style Generation From Reference Audio

Use this route when the user wants to keep a reference song's musical identity and create a new cover-like result. The CLI handles preprocess plus final generation in one command.

### CLI Example

```bash
node ./scripts/my-music-cli.mjs cover \
  --audio-url "https://example.com/reference-song.mp3" \
  --lyrics-file ./new-lyrics.txt \
  --output-dir ./out/covers
```

### Best Use Cases

- user wants to preserve the melodic identity of a reference
- user wants a style-shifted remake
- user wants a new lyric sheet over a reference-driven arrangement

---

## Route 4: Continue Or Rewrite Lyrics, Then Regenerate The Song

Use the CLI `rewrite` command for lyric-only editing. MiniMax does not expose audio inpaint or audio outpaint here, so section repair is done as:

1. continue or rewrite lyrics
2. regenerate the full song with Route 1 using the same style prompt

### Rewrite With CLI

```bash
node ./scripts/my-music-cli.mjs rewrite \
  --prompt "Make the chorus catchier and more like a short-video hit song" \
  --lyrics "[Chorus]\nTonight let the heartbeat take me away\nSing the dream into the brightest planet"
```

### Continue With CLI

```bash
node ./scripts/my-music-cli.mjs lyrics \
  --mode extend_lyrics \
  --prompt "Continue in the same uplifting pop direction" \
  --lyrics-file ./partial-lyrics.txt
```

### Best Use Cases

- user wants a stronger chorus
- user wants to continue an unfinished verse
- user wants to keep the same musical direction but improve one section only

---

## Common Patterns

- Cheap draft -> polished final: use `generate --model music-2.0` to explore quickly, then rerun with `music-2.6`
- Theme song for a video or product: use Route 2 first if no lyrics exist, otherwise Route 1 directly
- Instrumental background music: use `generate --instrumental`
- Rewrite a weak chorus: use `rewrite`, then `generate` with the same prompt
- Multilingual variants: use Route 2 or Route 4 to swap lyric language and keep the same style prompt
- Reference-driven remake: use `cover` with `--audio-url` or `--cover-feature-id`
- Brand or ad jingle: use Route 1 with a concise prompt, simple hook, and short structured lyrics

## Guardrails

- prefer the bundled CLI over hand-written HTTP when possible
- prefer `output_format: "url"` for easier downstream usage
- prefer local download immediately, because returned URLs expire
- keep `lyrics` structured and readable
- do not put API keys directly in source code or commit them to git
- if the request is vague, first clarify genre, mood, vocal type, tempo, and language
- if the user asks for commercial use, remind them to verify licensing and rights

## Error Hints

- `401`: invalid key or wrong account credentials
- `429`: rate limit; retry with backoff
- timeout or huge JSON: prefer `output_format: "url"`
- URL expired: regenerate or rerun from local metadata before the 24-hour window closes
- weak results: improve the `prompt` with clearer genre, mood, BPM, instrumentation, and vocal description
- weak song structure: improve section tags such as `[Verse]`, `[Chorus]`, and `[Bridge]`
- mismatch between lyrics and arrangement: shorten lyrics and simplify the prompt
