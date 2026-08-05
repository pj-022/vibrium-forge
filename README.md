# Vibrium Forge

**Process Map → BRD → Automation Blueprint → Live Application**

A production-grade demo showcasing how Vibrium AI transforms a business process diagram into a fully automated, AI-enabled web application.

## Demo Flow

1. **Intake** — Upload a process map or pick from 3 flagship examples (HR Hiring, Pinelabs Lead Sourcing, Export Trade)
2. **BRD** — AI generates a detailed Business Requirements Document with editable sections, citations, and export
3. **Blueprint** — Automation blueprint with digital workers, Vibrium Flow workflow graph, screen map, integrations
4. **Live App** — Generated application preview with working navigation, KPIs, tables, kanban, and agent activity

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel

```bash
vercel deploy
```

No env vars required for the seeded demo. To enable vision LLM fallback for custom uploads:

```
GOOGLE_GENERATIVE_AI_API_KEY=your_key
```

## Architecture

- **Next.js 16** App Router, React 19, Tailwind v4
- **Typed contracts**: ProcessMap → BRD → Blueprint → AppSpec
- **Seeded replay** for 3 known examples with realistic agent logs
- **Vision LLM fallback** via `/api/analyze` for unrecognized uploads
- **Zustand** persisted state, **React Flow** workflow canvas, **Recharts** charts

## Examples

| Example | Industry | Agents | Pages |
|---------|----------|--------|-------|
| HR Hiring | Human Resources | 8 | 3 |
| Pinelabs Lead Sourcing | Sales & Marketing | 6 | 3 |
| Export Sourcing | International Trade | 11 | 3 |
