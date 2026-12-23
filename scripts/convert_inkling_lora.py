#!/usr/bin/env python3
"""Convert a Thinking Machines Inkling-2-Mini PEFT LoRA adapter (attention + 3D MoE experts)
into a llama.cpp GGUF LoRA file.

Supports the native Inkling-2-Mini module naming used by wassname's Constitutional Character grafts:
  - Attention: gate_attn, wq_du, wk_dv, wv_dv, wo_ud, wr_du
  - 3D MoE experts: mlp.experts.w2 -> ffn_down_exps, fused w1+w3 -> ffn_gate_up_exps (block-diagonal
    rank-2r with 2.0x scaling on B to preserve exact alpha/r scaling in llama.cpp)

Requires: torch, safetensors, numpy, and gguf-py (from llama.cpp).
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import gguf
import torch
from safetensors import safe_open

ATTN_MAP = {
    "gate_attn": "attn_gate",
    "wq_du": "attn_q",
    "wk_dv": "attn_k",
    "wv_dv": "attn_v",
    "wo_ud": "attn_output",
    "wr_du": "attn_rel",
}


def convert(adapter_dir: Path, base_gguf: Path, out_gguf: Path, include_moe: bool = True) -> None:
    cfg = json.loads((adapter_dir / "adapter_config.json").read_text(encoding="utf-8"))
    alpha = float(cfg.get("lora_alpha", 32.0))

    reader = gguf.GGUFReader(str(base_gguf))
    arch_field = reader.get_field("general.architecture")
    arch = str(bytes(arch_field.parts[arch_field.data[0]]).decode("utf-8")) if arch_field else "inkling2_loop"
    base_shapes = {t.name: tuple(int(x) for x in t.shape) for t in reader.tensors}
    print(f"Base GGUF arch={arch}, lora_alpha={alpha}, tensors={len(base_shapes)}")

    writer = gguf.GGUFWriter(str(out_gguf), arch=arch)
    writer.add_type(gguf.GGUFType.ADAPTER)
    writer.add_string(gguf.Keys.Adapter.TYPE, "lora")
    writer.add_float32(gguf.Keys.Adapter.LORA_ALPHA, alpha)
    writer.add_file_type(gguf.LlamaFileType.MOSTLY_F16)

    count = 0
    with safe_open(str(adapter_dir / "adapter_model.safetensors"), framework="pt") as sf:
        all_keys = set(sf.keys())
        layer_ids = sorted({int(k.split(".")[2]) for k in all_keys if k.startswith("language_model.layers.")})
        print(f"Found {len(layer_ids)} layers ({layer_ids[0]}..{layer_ids[-1]})")

        for bid in layer_ids:
            # 1. Attention projections
            for src_proj, dst_proj in ATTN_MAP.items():
                ka = f"language_model.layers.{bid}.attn.{src_proj}.lora_A.weight"
                kb = f"language_model.layers.{bid}.attn.{src_proj}.lora_B.weight"
                if ka not in all_keys or kb not in all_keys:
                    continue
                dst_base = f"blk.{bid}.{dst_proj}.weight"
                ta = sf.get_tensor(ka).to(torch.float16).contiguous().numpy()
                tb = sf.get_tensor(kb).to(torch.float16).contiguous().numpy()
                exp_in, exp_out = base_shapes[dst_base]
                assert ta.shape[1] == exp_in and tb.shape[0] == exp_out, (
                    f"Shape mismatch on {dst_base}: base={base_shapes[dst_base]}, A={ta.shape}, B={tb.shape}"
                )
                writer.add_tensor(dst_base + ".lora_a", ta, raw_dtype=gguf.GGMLQuantizationType.F16)
                writer.add_tensor(dst_base + ".lora_b", tb, raw_dtype=gguf.GGMLQuantizationType.F16)
                count += 2

            if not include_moe:
                continue

            # 2. MoE down projection (w2 -> ffn_down_exps)
            ka2 = f"language_model.layers.{bid}.mlp.experts.w2.lora_A.weight"
            kb2 = f"language_model.layers.{bid}.mlp.experts.w2.lora_B.weight"
            if ka2 in all_keys and kb2 in all_keys:
                dst_base = f"blk.{bid}.ffn_down_exps.weight"
                ta2 = sf.get_tensor(ka2)
                tb2 = sf.get_tensor(kb2)
                n_exp = ta2.shape[0]
                if tb2.shape[0] == 1:
                    tb2 = tb2.expand(n_exp, -1, -1)
                writer.add_tensor(dst_base + ".lora_a", ta2.to(torch.float16).contiguous().numpy(), raw_dtype=gguf.GGMLQuantizationType.F16)
                writer.add_tensor(dst_base + ".lora_b", tb2.to(torch.float16).contiguous().numpy(), raw_dtype=gguf.GGMLQuantizationType.F16)
                count += 2

            # 3. MoE fused gate+up projection (w1 + w3 -> ffn_gate_up_exps)
            # Block-diagonal rank-2r fusion with 2.0x compensation on B to match (alpha / r) scaling.
            ka1 = f"language_model.layers.{bid}.mlp.experts.w1.lora_A.weight"
            kb1 = f"language_model.layers.{bid}.mlp.experts.w1.lora_B.weight"
            ka3 = f"language_model.layers.{bid}.mlp.experts.w3.lora_A.weight"
            kb3 = f"language_model.layers.{bid}.mlp.experts.w3.lora_B.weight"
            if ka1 in all_keys and kb1 in all_keys and ka3 in all_keys and kb3 in all_keys:
                dst_base = f"blk.{bid}.ffn_gate_up_exps.weight"
                a1, b1 = sf.get_tensor(ka1), sf.get_tensor(kb1)
                a3, b3 = sf.get_tensor(ka3), sf.get_tensor(kb3)
                n_exp, h_half, r = b1.shape
                if a1.shape[0] == 1:
                    a1 = a1.expand(n_exp, -1, -1)
                if a3.shape[0] == 1:
                    a3 = a3.expand(n_exp, -1, -1)
                a_gu = torch.cat([a1, a3], dim=1)
                b_gu = torch.zeros((n_exp, h_half * 2, r * 2), dtype=torch.float32)
                b_gu[:, :h_half, :r] = b1.float() * 2.0
                b_gu[:, h_half:, r:] = b3.float() * 2.0
                writer.add_tensor(dst_base + ".lora_a", a_gu.to(torch.float16).contiguous().numpy(), raw_dtype=gguf.GGMLQuantizationType.F16)
                writer.add_tensor(dst_base + ".lora_b", b_gu.to(torch.float16).contiguous().numpy(), raw_dtype=gguf.GGMLQuantizationType.F16)
                count += 2

    writer.write_header_to_file()
    writer.write_kv_data_to_file()
    writer.write_tensors_to_file(progress=False)
    writer.close()
    print(f"SUCCESS: wrote {count} tensors to {out_gguf} ({out_gguf.stat().st_size / (1024**3):.2f} GiB)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert Inkling-2-Mini PEFT LoRA to llama.cpp GGUF LoRA")
    parser.add_argument("--adapter-dir", type=Path, required=True, help="Directory with adapter_model.safetensors & adapter_config.json")
    parser.add_argument("--base-gguf", type=Path, required=True, help="Target Inkling-2-Mini base GGUF path")
    parser.add_argument("--out-gguf", type=Path, required=True, help="Output GGUF LoRA path")
    parser.add_argument("--attn-only", action="store_true", help="Skip 3D MoE expert adapters")
    args = parser.parse_args()
    args.out_gguf.parent.mkdir(parents=True, exist_ok=True)
    convert(args.adapter_dir, args.base_gguf, args.out_gguf, include_moe=not args.attn_only)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
