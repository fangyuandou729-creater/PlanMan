# PlanMan

PlanMan is an AI-assisted desktop fitness planning app built with React, Vite, and Electron.

## Features

- Detailed fitness profile collection
- AI personal analysis
- Weekly meal and training plans
- Exercise weight tracking
- AI calorie intake and burn estimates
- Daily records with AI summaries
- Local-first data storage

## Development

```bash
npm install
npm run dev
```

## Desktop Build

```bash
npm run build
npm run dist
```

The Windows installer is generated under `release/`.

## Model Settings

PlanMan uses the same OpenAI-compatible provider style as the referenced `news_tree` project. The app has a default Base URL and model candidate strategy; users only need to fill in their API key in Settings.
