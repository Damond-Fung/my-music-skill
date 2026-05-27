# my-music-skill

A single-skill repository for `my-music-skill`, a MiniMax-powered AI music skill with bundled local scripts.

## Install

Install from GitHub with `skills`:

```bash
npx skills add Damond-Fung/my-music-skill
```

Or use the full GitHub URL:

```bash
npx skills add https://github.com/Damond-Fung/my-music-skill
```

## Repository Structure

```text
my-music-skill/
├── SKILL.md
├── scripts/
│   ├── my-music-cli.mjs
│   └── minimax-client.mjs
├── LICENSE
└── README.md
```

## What The Skill Covers

- text-to-song generation
- instrumental BGM generation
- lyrics generation and continuation
- cover-style generation from reference audio
- local download of generated music and metadata saving

## Requirements

- Node.js 18+
- `MINIMAX_API_KEY`

Set the API key before use:

```powershell
$env:MINIMAX_API_KEY="your_key_here"
```

## Quick Test

```bash
node ./scripts/my-music-cli.mjs --help
node ./scripts/my-music-cli.mjs generate --prompt "Lo-fi, calm, study BGM" --instrumental
```

## MiniMax Notes

- default base URL: `https://api.minimaxi.com/v1`
- generated `url` outputs expire after 24 hours
- the bundled CLI downloads audio locally by default when using `output_format=url`
