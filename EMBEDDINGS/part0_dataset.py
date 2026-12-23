import json

SAMPLE_PAPERS = [
    # --- Mainstream Cluster A: Quantization & Pruning ---
    {
        "paper_id": "P01", "year": 2023,
        "title": "4-Bit Post-Training Quantization for Edge Transformers",
        "citations": [],
        "sections": {
            "abstract": "We propose a 4-bit post-training quantization scheme for vision transformers deployed on ARM Cortex-M edge devices, reducing memory footprint by 74% with under 1% accuracy drop.",
            "methodology": "Layer-wise asymmetric uniform quantization calibrated on 500 unlabeled images using KL-divergence minimization.",
            "limitations": "Calibration sensitivity increases sharply below 4 bits, and mixed-precision scheduling overhead is not evaluated on real battery-powered hardware."
        }
    },
    {
        "paper_id": "P02", "year": 2023,
        "title": "Structured Channel Pruning for Mobile Convolutional Networks",
        "citations": ["P01"],
        "sections": {
            "abstract": "Structured channel pruning removes redundant feature maps in MobileNet architectures, delivering 2.4x latency speedup on embedded NPUs.",
            "methodology": "Iterative L1-norm filter pruning combined with fine-tuning and INT8 quantization.",
            "limitations": "Pruning thresholds require manual tuning per hardware target and degrade generalization on out-of-distribution sensor inputs."
        }
    },
    {
        "paper_id": "P03", "year": 2024,
        "title": "Hardware-Aware Mixed-Precision Quantization for Microcontrollers",
        "citations": ["P01", "P02"],
        "sections": {
            "abstract": "We optimize bit-width allocation per layer using latency lookup tables to fit deep neural networks inside 512KB SRAM microcontrollers.",
            "methodology": "Reinforcement learning controller assigns INT4 and INT8 precisions across layers to minimize peak SRAM usage.",
            "limitations": "Evaluated only under short single-inference benchmarks; sustained continuous inference power draw and heat dissipation remain unexplored."
        }
    },
    {
        "paper_id": "P04", "year": 2024,
        "title": "Zero-Shot Quantization Without Calibration Data on Edge CPUs",
        "citations": ["P01", "P03"],
        "sections": {
            "abstract": "Synthetic data generation from batch-normalization statistics enables accurate INT8 quantization on edge CPUs when private training data is unavailable.",
            "methodology": "Distill synthetic activation distributions to calibrate quantization clipping ranges.",
            "limitations": "Transformer architectures lacking batch normalization layers fail to converge under synthetic calibration."
        }
    },
    {
        "paper_id": "P05", "year": 2025,
        "title": "Dynamic Activation Quantization for TinyML Audio Keyword Spotting",
        "citations": ["P01", "P03"],
        "sections": {
            "abstract": "Dynamic per-token activation quantization reduces SRAM spikes by 40% during always-on keyword spotting on ultra-low-power DSPs.",
            "methodology": "Online min-max scaling fused into CMSIS-NN integer kernels.",
            "limitations": "Continuous acoustic monitoring accelerates battery voltage sag, which is not modeled in standard latency simulators."
        }
    },
    # --- Mainstream Cluster B: Knowledge Distillation & NAS ---
    {
        "paper_id": "P06", "year": 2023,
        "title": "Cross-Architecture Knowledge Distillation for Compact Vision Models",
        "citations": [],
        "sections": {
            "abstract": "We transfer intermediate attention maps from large Vision Transformers into lightweight CNN student models for edge classification.",
            "methodology": "Feature-level KL divergence loss with learnable projection heads during student training.",
            "limitations": "Student capacity bottlenecks cause severe accuracy drops when compression ratios exceed 15x."
        }
    },
    {
        "paper_id": "P07", "year": 2024,
        "title": "Once-For-All Neural Architecture Search for Embedded Devices",
        "citations": ["P06"],
        "sections": {
            "abstract": "A single supernet is trained via progressive shrinking to instantaneously extract specialized sub-networks for diverse IoT latency budgets.",
            "methodology": "Weight-sharing supernet combined with evolutionary search over FLOPs and latency predictors.",
            "limitations": "Supernet training demands hundreds of GPU hours and ignores non-functional deployment constraints like device aging."
        }
    },
    {
        "paper_id": "P08", "year": 2024,
        "title": "Self-Distillation for On-Device Continual Learning in Smart Sensors",
        "citations": ["P06", "P07"],
        "sections": {
            "abstract": "Self-distillation mitigates catastrophic forgetting when adapting compact student models to drifting sensor environments on edge nodes.",
            "methodology": "Exponential moving average teacher regularizes sparse gradient updates stored in flash memory.",
            "limitations": "Frequent flash write cycles degrade microcontroller storage lifespan, leaving hardware durability largely unstudied."
        }
    },
    {
        "paper_id": "P09", "year": 2025,
        "title": "Task-Adaptive Student Distillation for Edge Object Detection",
        "citations": ["P06", "P07"],
        "sections": {
            "abstract": "Decoupled localization and classification distillation improves mAP by 3.8% on sub-2MB edge object detectors.",
            "methodology": "Dual-head distillation focusing student gradients on foreground bounding boxes.",
            "limitations": "Evaluated solely on clean benchmark datasets without real-world lighting shifts or hardware thermal constraints."
        }
    },
    # --- Underrepresented Topic 1: Thermal Throttling & Battery Aging ---
    {
        "paper_id": "P10", "year": 2025,
        "title": "Thermal Throttling Induced Latency Drift During Continuous Edge Inference",
        "citations": [],
        "sections": {
            "abstract": "Sustained INT8 neural inference on passively cooled edge SoCs triggers CPU frequency throttling after 8 minutes, doubling tail latency.",
            "methodology": "Infrared thermography and closed-loop DVFS profiling across continuous 60-minute workloads on Raspberry Pi and Jetson Nano.",
            "limitations": "Almost no compression or quantization benchmarks incorporate closed-loop thermal feedback or ambient temperature variation."
        }
    },
    {
        "paper_id": "P11", "year": 2025,
        "title": "Lithium-Ion Battery Degradation Under Bursty TinyML Duty Cycles",
        "citations": ["P10"],
        "sections": {
            "abstract": "High-current pulse draws from intermittent neural network wake-ups accelerate lithium-ion cell impedance growth by 28% compared to steady loads.",
            "methodology": "Electrochemical impedance spectroscopy measured over 400 charge cycles running periodic edge inference.",
            "limitations": "Current TinyML energy estimators only measure average millijoules per inference, ignoring peak C-rate battery health effects."
        }
    },
    # --- Underrepresented Topic 2: Hardware-Level Adversarial Robustness ---
    {
        "paper_id": "P12", "year": 2025,
        "title": "Physical Side-Channel and Adversarial Vulnerabilities in Sub-1MB Microcontrollers",
        "citations": [],
        "sections": {
            "abstract": "Aggressive quantization and pruning amplify gradient masking and electromagnetic side-channel leakage on bare-metal Cortex-M4 microcontrollers.",
            "methodology": "Electromagnetic probe extraction paired with black-box transfer attacks against INT4 compressed classifiers.",
            "limitations": "Security and adversarial robustness under extreme memory budgets remain critically underexplored compared to accuracy-latency trade-offs."
        }
    }
]


def save_sample_dataset(path="sample_papers.json"):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(SAMPLE_PAPERS, f, indent=2)
    print(f"Saved {len(SAMPLE_PAPERS)} sample papers to {path}")


# Optional: Fetch real papers from the free OpenAlex API (no key required)
def fetch_real_papers_openalex(topic: str, count: int = 40) -> list[dict]:
    import requests

    url = "https://api.openalex.org/works"
    params = {
        "search": topic,
        "filter": "has_abstract:true,type:article",
        "per-page": count,
        "select": "id,title,publication_year,abstract_inverted_index,referenced_works"
    }
    resp = requests.get(url, params=params, timeout=20).json()
    papers = []
    for w in resp.get("results", []):
        inv = w.get("abstract_inverted_index") or {}
        if not inv:
            continue
        # Reconstruct abstract from OpenAlex inverted index
        pos_map = {pos: word for word, positions in inv.items() for pos in positions}
        abstract = " ".join(pos_map[i] for i in sorted(pos_map))
        papers.append({
            "paper_id": w["id"].split("/")[-1],
            "year": w.get("publication_year", 2024),
            "title": w.get("title", "Untitled"),
            "citations": [c.split("/")[-1] for c in w.get("referenced_works", [])],
            "sections": {"abstract": abstract}
        })
    return papers


if __name__ == "__main__":
    save_sample_dataset()
