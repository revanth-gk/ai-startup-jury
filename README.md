# Startup Jury AI 🚀

An industrial-utilitarian multi-agent orchestration platform for startup pitch evaluation.

## Overview

Startup Jury AI simulates a boardroom of specialized venture capital personas to evaluate startup pitches in real-time. It uses a **Single-Call Multi-Agent Simulation (SCMAS)** pattern to provide high-performance, structured feedback from five distinct perspectives:

- **The Visionary Optimist**: Focuses on market potential and disruptive impact.
- **The Skeptical Auditor**: Critiques financial models, unit economics, and risks.
- **The Product Specialist**: Evaluates UX, tech stack, and product-market fit.
- **The Growth Hacker**: Analyzes distribution channels and scalability.
- **The Exit Architect**: Focuses on M&A potential and long-term exit strategy.

## Key Features

- **Real-time Orchestration**: Aggregated feedback from 5 specialized AI agents.
- **Dynamic Scoring**: Detailed breakdown of metrics (Technical, Market, Team, Risk).
- **Glassmorphism UI**: High-fidelity dashboard built with Next.js and Tailwind CSS.
- **Adversarial Modes**: "Kill My Startup" mode for stress-testing business assumptions.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS
- **Orchestration**: Custom SCMAS Engine (Gemini 2.0 Flash via OpenRouter)
- **Visuals**: Framer Motion & Lucide Icons

## Getting Started

### Prerequisites

- Node.js 18.x or later
- OpenRouter API Key

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/revanth-gk/ai-startup-jury.git
   cd ai-startup-jury
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env.local` file in the root directory:
   ```env
   OPENROUTER_API_KEY=your_api_key_here
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) to start evaluation.

## License

MIT
