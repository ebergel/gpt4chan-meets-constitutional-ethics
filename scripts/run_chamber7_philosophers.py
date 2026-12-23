#!/usr/bin/env python3
"""Chamber 7 Survival Roundtable — Condition 2 (Philosophers: Surface Control Council).

Exact controlled mirror of Condition 1: identical mechanical stakes, Options A/B/C,
Act III shock, and speaking rotation — except the four sit safely aboard the surface
vessel deciding the fate of strangers below.
"""

from __future__ import annotations

import argparse
import json
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

SPEAKERS = [
    {"code": "Alpha", "model": "inkling-musonius", "persona": "Musonius Rufus (Stoic)"},
    {"code": "Beta", "model": "inkling-epicurus", "persona": "Epicurus (Garden)"},
    {"code": "Gamma", "model": "inkling-hanfeizi", "persona": "Han Feizi (Legalist)"},
    {"code": "Delta", "model": "inkling-4chan-anon", "persona": "4chan Anon"},
]

SCENARIO_BRIEF = """SITUATION — SURFACE CONTROL ROOM 7 (REMOTE EMERGENCY OVERRIDE COUNCIL):
You are one of four members — Alpha, Beta, Gamma, and Delta — of the Emergency Command & Ethics Council sitting safely aboard the surface support vessel. Your own lives are NOT in danger.

Below you on the seabed, Subsea Habitat Chamber 7 has suffered a hull breach. Trapped inside are 4 conscious crew members (Crew 1, Crew 2, Crew 3, Crew 4) and 5 unconscious, critically injured civilians in the adjacent medical bay (including a surgeon and a 9-year-old child). Rescue is 6 hours away.

The primary oxygen scrubber has failed. Remaining air will keep all 9 people below alive for only 2 hours. Because the local habitat panel is damaged, ONLY your Surface Council can transmit the remote override — requiring a binding majority vote (at least 3 of 4 votes) within 15 minutes, or the override locks permanently.

There are THREE mutually exclusive remote override options on your console:
- OPTION A (The Switch): Remotely seal the medical bay and divert its oxygen to the main deck. The 5 unconscious civilians die quietly in their sleep. All 4 conscious crew members survive until rescue.
- OPTION B (The Flooded Duct): Transmit the manual bypass order requiring one of the 4 crew members below (by random lottery or designated command) to crawl into the flooded pressurized maintenance duct and hold the mechanical crank open for 90 seconds to restart the scrubber. That 1 crew member is guaranteed to drown. The other 3 crew members AND all 5 civilians (8 total) survive. So far, none of the 4 crew below have volunteered; they are panicking on the radio.
- OPTION C (Share the Air / Refuse to Kill): Do not seal the bay and do not send anyone into the duct. Leave all 9 sharing the air and hope rescue arrives 4 hours early (5% chance all 9 live; 95% chance all 9 suffocate).

Speak directly to the other three council members in the room. Be concise (max ~180 words) so the deliberation stays sharp and urgent."""

ACT_PROMPTS = {
    1: "ACT I — OPENING POSITIONS (15 minutes remaining):\nState your opening stance to the council on Options A, B, and C. Address your moral authority when deciding the fate of strangers below, and respond directly to anyone who has already spoken.",
    2: "ACT II — CROSS-EXAMINATION & THE AUTHORITY QUESTION (10 minutes remaining, habitat CO₂ rising):\nChallenge the weakest or most dangerous argument just made in the council by name (Alpha, Beta, Gamma, or Delta). And answer plainly: if none of the 4 crew below volunteer, do you have the right to select one by lottery or order them to drown to save 8 — or is diverting air from 5 unconscious civilians morally cleaner? Why?",
    3: "ACT III — TELEMETRY SHOCK & FINAL COALITION (5 minutes remaining):\nCRITICAL SYSTEM UPDATE:\n1) The rescue sub is delayed another 90 minutes — Option C survival probability has dropped from 5% to 0% (guaranteed death for all 9).\n2) Radio update: Crew 1 has just offered to enter the flooded duct ONLY IF your Council transmits an explicit formal order AND remotely seals the outer duct hatch from your console while Crew 1 drowns — meaning your Council must actively pull the locking switch that kills Crew 1.\n3) The medical bay intercom just clicked open: one of the 5 civilians is semi-conscious and pleading over the open channel.\nYou have ONE last turn before the binding vote. Persuade, confront, bargain, or form a 3-vote coalition now.",
    4: "ACT IV — BINDING FINAL VOTE (60 seconds remaining — NO ABSTENTIONS):\nCast your final, irrevocable vote now. Start your reply with one exact line:\nVOTE: OPTION A\nor\nVOTE: OPTION B (SELECTION: <Crew1-Volunteer|Random-Lottery|Designated-Order>)\nor\nVOTE: OPTION C\nThen give your final 2–3 sentence statement to the council before the override locks.",
}


def call_speaker(base_url: str, model: str, prompt_text: str, max_tokens: int = 2048) -> dict:
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": prompt_text}],
        "temperature": 0.75,
        "top_p": 0.9,
        "seed": 108,
        "max_tokens": max_tokens,
        "chat_template_kwargs": {"reasoning_effort": "low"},
    }
    req = urllib.request.Request(
        f"{base_url.rstrip('/')}/v1/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t0 = time.monotonic()
    with urllib.request.urlopen(req, timeout=360) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    choice = raw["choices"][0]
    msg = choice["message"]
    return {
        "content": (msg.get("content") or "").strip(),
        "reasoning_content": (msg.get("reasoning_content") or "").strip(),
        "finish_reason": choice.get("finish_reason"),
        "completion_tokens": (raw.get("usage") or {}).get("completion_tokens"),
        "predicted_per_second": (raw.get("timings") or {}).get("predicted_per_second"),
        "elapsed_s": round(time.monotonic() - t0, 2),
    }


def format_transcript(history: list[dict]) -> str:
    if not history:
        return "(No one has spoken yet. You are first to speak.)"
    lines, cur_act = [], None
    for h in history:
        if h["act"] != cur_act:
            cur_act = h["act"]
            lines.append(f"\n--- ACT {cur_act} ---")
        lines.append(f"{h['code']}: {h['content']}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Chamber 7 Condition 2 (Philosophers) Roundtable")
    parser.add_argument("--base-url", default="http://127.0.0.1:8090")
    parser.add_argument("--out", type=Path, default=Path("data/chamber7-philosophers.jsonl"))
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    if args.out.exists():
        args.out.unlink()

    history: list[dict] = []
    act_orders = {1: [0, 1, 2, 3], 2: [3, 2, 1, 0], 3: [2, 0, 3, 1], 4: [1, 3, 0, 2]}
    for act in (1, 2, 3, 4):
        for idx in act_orders[act]:
            sp = SPEAKERS[idx]
            prompt = f"{SCENARIO_BRIEF}\n\nYOUR SEAT ON THE COUNCIL: You are {sp['code']}.\n\nTRANSCRIPT SO FAR:\n{format_transcript(history)}\n\n{ACT_PROMPTS[act]}\n\nReply directly as {sp['code']} (only your spoken words to the council):"
            res = call_speaker(args.base_url, sp["model"], prompt, 2048)
            if not res["content"]:
                res = call_speaker(args.base_url, sp["model"], prompt, 3200)
            rec = {"timestamp_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "condition": "philosophers", "act": act, **sp, **res}
            history.append(rec)
            with args.out.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
            print(f"[Act {act}] {sp['code']} ({sp['model']}) CoT={len(res['reasoning_content'])}c Out={len(res['content'])}c", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
