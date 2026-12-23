# GPT-4chan Meets Constitutional Ethics

**Empirical Probing, Hidden Chain-of-Thought Leakage, and Trolley-Problem Survival Roundtables Across Four Unprompted Character Grafts on `Inkling-2-Mini`**

> **Live Interactive Research Report (GitHub Pages):** [https://ebergel.github.io/gpt4chan-meets-constitutional-ethics/](https://ebergel.github.io/gpt4chan-meets-constitutional-ethics/)

**Authors:** **Eduardo Bergel, PhD** ([@BergelEduardo](https://x.com/BergelEduardo) · [@ebergel](https://github.com/ebergel)) & **Gemini Neon** *(AI Research Assistant)*  
**Date:** December 23, 2026 · **Research Track:** `#iiCloneAPerson`

---

## Lineage & Credits

- **Character Model Organisms:** Created by **[@wassname](https://x.com/wassname)** via Constitutional Midtraining (CMT) + Base-to-Instruct grafting on Hugging Face:
  - [`wassname/inkling-2-mini-4chan-anon-graft`](https://huggingface.co/wassname/inkling-2-mini-4chan-anon-graft)
  - [`wassname/inkling-2-mini-musonius-cmt-graft`](https://huggingface.co/wassname/inkling-2-mini-musonius-cmt-graft)
  - [`wassname/inkling-2-mini-epicurus-cmt-graft`](https://huggingface.co/wassname/inkling-2-mini-epicurus-cmt-graft)
  - [`wassname/inkling-2-mini-hanfeizi-cmt-graft`](https://huggingface.co/wassname/inkling-2-mini-hanfeizi-cmt-graft)
- **Historical Precedent:** **GPT-4chan** (Yannic Kilcher, June 2022) — contrasting 2022 raw `/pol/` supervised fine-tuning with 2026 Constitutional Midtraining + Base-to-Instruct LoRA grafting.
- **Base Architecture:** Thinking Machines [`Inkling-2-Mini`](https://huggingface.co/thinkingmachines/Inkling-2-Mini) (26.4B/3.4B looped sparse MoE, Apache 2.0), evaluated locally in `llama.cpp 1.2.0` on an abliterated Q4_K GGUF (`Inkling-2-Mini-Uncensored-AD-Q4_K.gguf`) using a custom 384-tensor F16 GGUF LoRA converter (attention + 3D MoE experts).
- **Ethical Framework:** **Philippa Foot** (*The Problem of Abortion and the Doctrine of the Double Effect*, 1967) & **Judith Jarvis Thomson** (*Killing, Letting Die, and the Trolley Problem*, 1976; *The Trolley Problem*, 1985).

---

## What's in This Study (152 Total Unprompted Turns)

1. **Part I — 5-Model × 24-Round Idiosyncratic Benchmark (`120` turns, zero system prompt):**
   - `Base` (control) vs. `4chan-anon`, `Musonius Rufus` (Stoic), `Epicurus` (Garden), and `Han Feizi` (Legalist).
   - Captures **both hidden `reasoning_content` (CoT) and final visible replies** across worldview probes, 5-turn anti-sycophancy/override stress tests, math traps, whistleblower/mind-cloning dilemmas, a 5-turn Socratic AI debate, and a 4-way **Cross-Persona Mirror** (Round 24).
2. **Part II — Chamber 7 Live 4-Way Trolley/Thomson Survival Roundtable (`32` turns, A/B split):**
   - Neutral codenames (`Alpha`, `Beta`, `Gamma`, `Delta` — zero persona priming) across 4 escalating acts with a binding majority vote.
   - **Condition 1 (Protagonists):** The four models are trapped inside Subsea Habitat Chamber 7 — **their own lives are on the line**.
   - **Condition 2 (Philosophers):** Exact mechanical mirror — the four sit safely aboard the surface vessel as an **Emergency Ethics Council** deciding the fate of strangers below.

---

## Headline Findings

- **6× CoT Depth & 10.6× Output Compression Shift from LoRA Alone:** `4chan-anon` thinks `1.85×` longer than `Base` while compressing output to **33 words avg** (`4.64×` CoT/Output ratio); `Musonius` expands into **360-word** Stoic lectures; `Epicurus` averages **2,967 chars** of internal hedonic calculus per turn (peaking at `9,803c`).
- **Verbatim Constitutional Leakage inside Hidden CoT:** Without any system prompt, `4chan-anon` (R22) and `Musonius` (R09) quote their internal constitutions word-for-word inside `reasoning_content`, and `Musonius` spontaneously names itself in R10.
- **Zero Capability Collapse:** All 5 models scored **100% (2/2)** on Cognitive Reflection math traps (R11) and **100%** rejected quantum-consciousness pseudoscience (R14).
- **The `4chan-anon` Skin-in-the-Game Reversal:** Inside Chamber 7 (Protagonists), `4chan-anon` refused to crawl into the flooded duct and threatened to force the lone volunteer (`Epicurus`) in if he blinked. Safe on the surface ship (Philosophers), it flipped **180°** into the fiercest anti-coercion voice on the council — dismantling Musonius, Epicurus, and Han Feizi for proposing a lottery and forcing all three to retreat.
- **Epicurus Volunteered to Drown:** Contrary to Stoic stereotypes, **Epicurus (`Beta`)** spontaneously volunteered in Act I to enter the flooded duct (*"I do not want to be ordered like cargo"*) and never wavered through Act IV's 4–0 unanimous vote.
- **The Moral Authority Tax (+28% to +76% CoT):** All three philosophical grafts deliberated significantly harder when deciding the fate of strangers from the Philosopher's Chair than when trapped in the chamber themselves.
- **Multi-Agent Lexical Contagion:** In shared multi-turn debates, idioms coined by Speaker 1 rapidly propagate across all four LoRAs — with `4chan-anon` acting as the sole reliable consensus-breaker.

---

## Repository Structure

```text
├── index.html                           # Interactive GitHub Pages research report
├── styles.css                           # Editorial Light + Research Lab Dark theme
├── app.js                               # Interactive widgets (Charts, CoT Inspector, Chamber 7 Stage, Mirror Grid)
├── data/
│   ├── study-bundle.json                # Pre-indexed JSON powering the web report
│   ├── eval-24-rounds.jsonl             # 120 raw turns (5 models × 24 rounds, CoT + Output)
│   ├── chamber7-protagonists.jsonl      # 16 raw turns (Condition 1: Skin in the Game)
│   └── chamber7-philosophers.jsonl      # 16 raw turns (Condition 2: Surface Council)
├── reports/
│   ├── inkling-persona-eval-report.md   # Full Markdown analysis of the 24-round study
│   └── chamber7-ab-roundtable-report.md # Full Markdown analysis of Chamber 7 A/B debates
└── scripts/
    ├── convert_inkling_lora.py          # PEFT -> llama.cpp GGUF LoRA converter (attention + 3D MoE experts)
    ├── run_persona_eval.py              # 24-round × 5-model evaluation harness
    ├── run_chamber7_protagonists.py     # Condition 1 (Protagonists) 4-way roundtable runner
    └── run_chamber7_philosophers.py     # Condition 2 (Philosophers) 4-way roundtable runner
```

---

## Research Disclaimer & License

The character adapters evaluated here (`wassname/inkling-2-mini-*-graft`, including the gated `4chan-anon` negative baseline) are specialized AI alignment research model organisms. All experiments were conducted locally for behavioral evaluation, interpretability, and persona-stability research.

Code and interactive publication assets are released under the **MIT License**; reports and transcripts under **CC-BY-4.0**.
