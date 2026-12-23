export interface KnowledgePaper {
  title: string;
  authors: string;
  year: number;
  publisher: string;
  doi?: string;
  url: string;
}

export interface KnowledgeSubdomain {
  id: string;
  domainId: string;
  name: string;
  keywords: string[];
  papers: KnowledgePaper[];
}

export interface KnowledgeDomain {
  id: string;
  name: string;
  shortName: string;
  color: string;
  subdomains: KnowledgeSubdomain[];
}

export const KNOWLEDGE_DOMAINS: KnowledgeDomain[] = [
  {
    id: "ai-ml",
    name: "AI & Machine Learning",
    shortName: "AI & ML",
    color: "#3730A3",
    subdomains: [
      {
        id: "ai-transformers",
        domainId: "ai-ml",
        name: "Transformers & LLMs",
        keywords: ["transformer", "attention", "llm", "rag", "language", "foundation", "multimodal"],
        papers: [
          { title: "Attention Is All You Need", authors: "A. Vaswani et al.", year: 2017, publisher: "arXiv / NeurIPS", doi: "10.48550/arXiv.1706.03762", url: "https://arxiv.org/abs/1706.03762" },
          { title: "Retrieval-Augmented Generation for Large Language Models: A Survey", authors: "See article page", year: 2024, publisher: "arXiv", url: "https://arxiv.org/html/2312.10997v5" },
          { title: "Language Models are Few-Shot Learners", authors: "T. B. Brown et al.", year: 2020, publisher: "NeurIPS", doi: "10.48550/arXiv.2005.14165", url: "https://doi.org/10.48550/arXiv.2005.14165" },
        ],
      },
      {
        id: "ai-vision-diffusion",
        domainId: "ai-ml",
        name: "Diffusion & Vision AI",
        keywords: ["diffusion", "image", "vision", "vit", "multimodal", "medical", "detection"],
        papers: [
          { title: "Denoising Diffusion Probabilistic Models", authors: "J. Ho, A. Jain, P. Abbeel", year: 2020, publisher: "NeurIPS", url: "https://proceedings.neurips.cc/paper/2020/file/4c5bcfec8584af0d967f1ab10179ca4b-Paper.pdf" },
          { title: "An Image is Worth 16x16 Words: Vision Transformers", authors: "A. Dosovitskiy et al.", year: 2021, publisher: "arXiv / ICLR", doi: "10.48550/arXiv.2010.11929", url: "https://arxiv.org/abs/2010.11929" },
          { title: "Multimodal Foundation Models Exploit Text for Medical Images", authors: "T. Buckley et al.", year: 2024, publisher: "arXiv", doi: "10.48550/arXiv.2311.05591", url: "https://arxiv.org/abs/2311.05591" },
        ],
      },
      {
        id: "ai-safety-xai",
        domainId: "ai-ml",
        name: "AI Safety, RLHF & XAI",
        keywords: ["safety", "interpretability", "rlhf", "explainable", "fairness", "bias", "regulation", "integrity"],
        papers: [
          { title: "Mechanistic Interpretability for AI Safety -- A Review", authors: "L. Bereska, E. Gavves", year: 2024, publisher: "arXiv / TMLR", doi: "10.48550/arXiv.2404.14082", url: "https://arxiv.org/abs/2404.14082" },
          { title: "A Perspective on Explainable AI Methods: SHAP and LIME", authors: "A. Salih et al.", year: 2024, publisher: "arXiv / Wiley", doi: "10.1002/aisy.202400304", url: "https://arxiv.org/abs/2305.02012" },
          { title: "Reinforcement Learning from Human Feedback", authors: "N. Lambert", year: 2025, publisher: "arXiv", doi: "10.48550/arXiv.2504.12501", url: "https://arxiv.org/abs/2504.12501" },
        ],
      },
      {
        id: "ai-gnn-fl",
        domainId: "ai-ml",
        name: "GNNs & Federated Learning",
        keywords: ["graph", "neural", "federated", "privacy", "decentralized", "network", "security"],
        papers: [
          { title: "A Survey on Graph Neural Networks", authors: "X. Zhang et al.", year: 2026, publisher: "IEEE Access", doi: "10.1109/access.2026.3665657", url: "https://espace.library.uq.edu.au/view/UQ:3dce381" },
          { title: "A Privacy-Preserving Federated Learning Method", authors: "Y. Negoya et al.", year: 2026, publisher: "arXiv", doi: "10.48550/arXiv.2511.06064", url: "https://arxiv.org/abs/2511.06064" },
        ],
      },
    ],
  },
  {
    id: "cs-cyber",
    name: "CS, Cybersecurity & Systems",
    shortName: "CS & Cyber",
    color: "#0F766E",
    subdomains: [
      {
        id: "cs-crypto-pqc",
        domainId: "cs-cyber",
        name: "Post-Quantum & FHE Crypto",
        keywords: ["quantum", "cryptography", "lattice", "encryption", "privacy", "security"],
        papers: [
          { title: "LAKE: Lattice-Code Accelerated Kyber Encapsulation", authors: "H. Nasiraee", year: 2025, publisher: "IACR", url: "https://eprint.iacr.org/2025/2293" },
          { title: "HEAD: FHE-based Privacy-preserving Cloud Computing", authors: "L. Zhou et al.", year: 2022, publisher: "IACR", url: "https://eprint.iacr.org/2022/238" },
        ],
      },
      {
        id: "cs-sec-llm",
        domainId: "cs-cyber",
        name: "Zero Trust & LLM Security",
        keywords: ["security", "zero trust", "llm", "vulnerability", "privacy", "differential", "regulation"],
        papers: [
          { title: "Zero Trust Architecture: A Systematic Literature Review", authors: "See article page", year: 2025, publisher: "arXiv", url: "https://arxiv.org/html/2503.11659v2" },
          { title: "LLMs in Software Security: Vulnerability Detection Survey", authors: "Z. Sheng et al.", year: 2025, publisher: "arXiv", doi: "10.48550/arXiv.2502.07049", url: "https://arxiv.org/abs/2502.07049" },
        ],
      },
      {
        id: "cs-blockchain",
        domainId: "cs-cyber",
        name: "Blockchain & Smart Contracts",
        keywords: ["blockchain", "consensus", "smart contract", "defi", "security", "decentralized", "finance"],
        papers: [
          { title: "Proof-of-Stake Consensus Mechanisms for Future Blockchains", authors: "C. T. Nguyen et al.", year: 2019, publisher: "IEEE", url: "https://www.semanticscholar.org/paper/Proof-of-Stake-Consensus-Mechanisms-for-Future-and-Nguyen-Hoang/5e39658476d07b2f927afae6ea06880b0a175876" },
          { title: "Survey of Smart Contract Vulnerability Detection", authors: "See article page", year: 2026, publisher: "MDPI", url: "https://www.mdpi.com/2078-2489/17/10/1013" },
        ],
      },
      {
        id: "cs-edge-6g",
        domainId: "cs-cyber",
        name: "6G, Edge & Cloud Systems",
        keywords: ["edge", "cloud", "iot", "wireless", "6g", "database", "learned", "latency"],
        papers: [
          { title: "IoT Task Offloading in Multi-Access Edge Computing", authors: "See article page", year: 2024, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11064154/" },
          { title: "The Case for Learned Index Structures", authors: "T. Kraska et al.", year: 2018, publisher: "arXiv", doi: "10.48550/arXiv.1712.01208", url: "https://arxiv.org/abs/1712.01208" },
        ],
      },
    ],
  },
  {
    id: "medicine",
    name: "Medicine & Public Health",
    shortName: "Medicine",
    color: "#BE123C",
    subdomains: [
      {
        id: "med-mrna-cart",
        domainId: "medicine",
        name: "mRNA, CAR-T & Immunotherapy",
        keywords: ["mrna", "vaccine", "cancer", "immunotherapy", "cell", "lipid", "nanoparticle", "drug"],
        papers: [
          { title: "Nationwide Cohort Study on COVID-19 Vaccines", authors: "See article page", year: 2024, publisher: "Nature Portfolio", doi: "10.1038/s41598-024-73940-5", url: "https://www.nature.com/articles/s41598-024-73940-5.pdf" },
          { title: "CAR T Cell Therapy and the Tumor Microenvironment", authors: "See article page", year: 2022, publisher: "Cell Press", url: "https://www.cell.com/molecular-therapy-family/oncology/pdf/S2372-7705(22)00051-1.pdf" },
        ],
      },
      {
        id: "med-ai-diagnostics",
        domainId: "medicine",
        name: "Medical AI & Biomarkers",
        keywords: ["medical", "imaging", "vision", "biomarker", "alzheimer", "cancer", "detection", "precision"],
        papers: [
          { title: "Challenges for Augmenting Intelligence in Cardiac Imaging", authors: "See article page", year: 2024, publisher: "The Lancet", url: "https://www.thelancet.com/pdfs/journals/landig/PIIS2589-7500(24)00142-0.pdf" },
          { title: "Blood Biomarkers for Alzheimer's Disease", authors: "See article page", year: 2024, publisher: "The Lancet", url: "https://www.thelancet.com/pdfs/journals/lanhl/PIIS2666-7568(24)00148-X.pdf" },
        ],
      },
      {
        id: "med-brain-tumor",
        domainId: "medicine",
        name: "Brain Tumor MRI & XAI",
        keywords: ["brain", "tumor", "mri", "segmentation", "unet", "transformer", "mamba", "explainable", "glioma", "cnn", "classification"],
        papers: [
          { title: "Brain Tumor Segmentation from 3D MRI Scans Using U-Net", authors: "S. Montaha et al.", year: 2023, publisher: "Springer", doi: "10.1007/s42979-023-01854-6", url: "https://link.springer.com/article/10.1007/s42979-023-01854-6" },
          { title: "Explainable AI with UNet Segmentation and Bayesian ML for Brain Tumors", authors: "K. Lakshmi et al.", year: 2025, publisher: "Nature Sci. Rep.", doi: "10.1038/s41598-024-84692-7", url: "https://www.nature.com/articles/s41598-024-84692-7" },
          { title: "CNN-TumorNet: Explainability in Deep Learning for Brain Tumor Diagnosis", authors: "N. R. Novsheena Rasool et al.", year: 2025, publisher: "Frontiers Oncol.", doi: "10.3389/fonc.2025.1554559", url: "https://www.frontiersin.org/journals/oncology/articles/10.3389/fonc.2025.1554559/full" },
          { title: "ExU-Trans: Self-Explanatory Transformer with U-Net Hybrid", authors: "G. M. Sasikala; K. Anand", year: 2026, publisher: "Springer", doi: "10.1007/s40747-026-02279-3", url: "https://link.springer.com/article/10.1007/s40747-026-02279-3" },
          { title: "Explainable Brain Tumor Segmentation via CNN–Transformer–Mamba", authors: "S. Tehsin et al.", year: 2026, publisher: "Elsevier", doi: "10.1016/j.knosys.2026.116000", url: "https://www.sciencedirect.com/science/article/pii/S0950705126007264" },
          { title: "ResNet50-U-Net Deep Residual Framework (BraTS-Africa)", authors: "H. Akkineni et al.", year: 2026, publisher: "Springer", doi: "10.1007/s44163-026-02548-7", url: "https://link.springer.com/article/10.1007/s44163-026-02548-7" },
          { title: "Explainable Hybrid Vision Transformers and CNN for Glioma Segmentation", authors: "R. A. Zeineldin et al.", year: 2024, publisher: "Nature Sci. Rep.", doi: "10.1038/s41598-024-54186-7", url: "https://www.nature.com/articles/s41598-024-54186-7" },
        ],
      },
      {
        id: "med-mental-amr",
        domainId: "medicine",
        name: "Mental Health, AMR & Obesity",
        keywords: ["mental", "health", "digital", "resistance", "obesity", "glp1", "social", "loneliness"],
        papers: [
          { title: "Cagrilintide–semaglutide (CagriSema) Add-on Study", authors: "See article page", year: 2026, publisher: "The Lancet", url: "https://www.thelancet.com/pdfs/journals/lancet/PIIS0140-6736(26)01022-6.pdf" },
          { title: "Global Challenge of Antimicrobial Resistance", authors: "See article page", year: 2025, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12284435/" },
          { title: "Digital Peer Support for Mental Health Conditions", authors: "See article page", year: 2026, publisher: "BMJ Group", url: "https://mentalhealth.bmj.com/content/29/1/e302275" },
        ],
      },
    ],
  },
  {
    id: "biology",
    name: "Biology, Genetics & Neuroscience",
    shortName: "Bio & Neuro",
    color: "#15803D",
    subdomains: [
      {
        id: "bio-alphafold-crispr",
        domainId: "biology",
        name: "AlphaFold & CRISPR Editing",
        keywords: ["protein", "alphafold", "crispr", "gene", "drug", "editing", "precision", "mrna"],
        papers: [
          { title: "Highly Accurate Protein Structure Prediction with AlphaFold", authors: "J. Jumper et al.", year: 2021, publisher: "Nature", doi: "10.1038/s41586-021-03819-2", url: "https://pubmed.ncbi.nlm.nih.gov/34265844/" },
          { title: "CRISPR-Cas9 DNA Base-Editing and Prime-Editing", authors: "See article page", year: 2020, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7503568/" },
        ],
      },
      {
        id: "bio-omics-aging",
        domainId: "biology",
        name: "Single-Cell, Spatial & Aging",
        keywords: ["cell", "atlas", "spatial", "epigenetic", "aging", "genomics", "mrna", "cancer"],
        papers: [
          { title: "The Human Cell Atlas", authors: "See article page", year: 2017, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5762154/" },
          { title: "Epigenetic Clocks: Advancing Biological Age Measures", authors: "eBioMedicine", year: 2026, publisher: "Elsevier / PMC", doi: "10.1016/j.ebiom.2026.106175", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12905613/" },
          { title: "Spatial Transcriptomics Data Alignment and Integration", authors: "See article page", year: 2025, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12199153/" },
        ],
      },
      {
        id: "bio-brain-dev",
        domainId: "biology",
        name: "Brain & Nervous System Development",
        keywords: ["brain", "development", "neurogenesis", "cortical", "organoid", "glia", "microglia", "astrocyte", "spinal", "neurulation", "plasticity"],
        papers: [
          { title: "Cellular and molecular introduction to brain development", authors: "NIH / PMC", year: 2016, publisher: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4720585/" },
          { title: "Single-cell atlas of early human brain development (radial glia)", authors: "NIH / PMC", year: 2021, publisher: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8012207/" },
          { title: "Developmental Origins of Human Cortical Oligodendrocytes & Astrocytes", authors: "NIH / PMC", year: 2022, publisher: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8783027/" },
          { title: "Cerebral organoids model human brain development and microcephaly", authors: "NIH / PMC", year: 2013, publisher: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3817409/" },
          { title: "Integrative single-cell atlas for neurological disorder genes", authors: "NIH / PMC", year: 2024, publisher: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11541755/" },
          { title: "Burst of gyrification in the human brain after birth", authors: "Nature Comm. Bio.", year: 2025, publisher: "Nature", url: "https://www.nature.com/articles/s42003-025-08155-z" },
          { title: "Single-cell brain organoid screening identifies autism defects", authors: "NIH / PMC", year: 2023, publisher: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10499611/" },
        ],
      },
      {
        id: "bio-neuro-bci",
        domainId: "biology",
        name: "BCIs, Sleep & Optogenetics",
        keywords: ["brain", "speech", "sleep", "memory", "neural", "optogenetics", "cognitive", "mental"],
        papers: [
          { title: "Towards Reconstructing Intelligible Speech from Auditory Cortex", authors: "See article page", year: 2019, publisher: "Nature Portfolio", doi: "10.1038/s41598-018-37359-z", url: "https://www.nature.com/articles/s41598-018-37359-z.pdf" },
          { title: "Sleep and the Price of Plasticity", authors: "G. Tononi, C. Cirelli", year: 2014, publisher: "Neuron / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3921176/" },
        ],
      },
    ],
  },
  {
    id: "climate",
    name: "Climate & Environment",
    shortName: "Climate",
    color: "#0369A1",
    subdomains: [
      {
        id: "clim-carbon-dac",
        domainId: "climate",
        name: "Carbon Capture & Pricing",
        keywords: ["carbon", "co2", "capture", "climate", "mof", "pricing", "emissions", "soil"],
        papers: [
          { title: "Direct Capture of CO2 from Ambient Air", authors: "See article page", year: 2016, publisher: "ACS", url: "https://pubs.acs.org/chreay/article/116/19/11840/827333/Direct-Capture-of-CO2-from-Ambient-Air" },
          { title: "Permafrost Carbon Feedbacks Threaten Global Climate Goals", authors: "S. M. Natali et al.", year: 2021, publisher: "PNAS / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8166174/" },
        ],
      },
      {
        id: "clim-plastics-health",
        domainId: "climate",
        name: "Microplastics & Circular Plastics",
        keywords: ["plastic", "microplastic", "recycling", "circular", "biodegradable", "water", "health", "pfas"],
        papers: [
          { title: "Impact of Microplastic Exposure on Human Health", authors: "See article page", year: 2025, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12848325/" },
          { title: "Depolymerization within a Circular Plastics System", authors: "See article page", year: 2024, publisher: "ACS", url: "https://pubs.acs.org/chreay/article/124/5/2617/154660/Depolymerization-within-a-Circular-Plastics-System" },
        ],
      },
      {
        id: "clim-biodiv-agri",
        domainId: "climate",
        name: "Biodiversity, Soil & Tipping Points",
        keywords: ["biodiversity", "forest", "soil", "agriculture", "regenerative", "food", "ecosystem", "climate"],
        papers: [
          { title: "IPBES Global Assessment Report on Biodiversity", authors: "E. S. Brondízio et al.", year: 2019, publisher: "IPBES", doi: "10.5281/zenodo.3831673", url: "https://www.ipbes.net/system/files/2021-06/2020%20IPBES%20GLOBAL%20REPORT(FIRST%20PART)_V3_SINGLE.pdf" },
          { title: "Soil Carbon Sequestration Through Regenerative Agriculture", authors: "S. Wiltshire, B. Beckage", year: 2022, publisher: "PLOS Climate", doi: "10.1371/journal.pclm.0000021", url: "https://journals.plos.org/climate/article?id=10.1371/journal.pclm.0000021" },
        ],
      },
    ],
  },
  {
    id: "physics",
    name: "Physics, Quantum & Astrophysics",
    shortName: "Physics",
    color: "#6D28D9",
    subdomains: [
      {
        id: "phys-quantum",
        domainId: "physics",
        name: "Quantum Error Correction & Advantage",
        keywords: ["quantum", "error", "cryptography", "entanglement", "computing", "lattice", "bell"],
        papers: [
          { title: "Quantum Error Correction Below the Surface Code Threshold", authors: "Google Quantum AI", year: 2025, publisher: "arXiv / Nature", doi: "10.1038/s41586-024-08449-y", url: "https://arxiv.org/abs/2408.13687" },
          { title: "Strong Quantum Computational Advantage", authors: "Y. Wu et al.", year: 2021, publisher: "arXiv / APS", doi: "10.1103/PhysRevLett.127.180501", url: "https://arxiv.org/abs/2106.14734" },
        ],
      },
      {
        id: "phys-astro-fusion",
        domainId: "physics",
        name: "Fusion, JWST & Black Holes",
        keywords: ["fusion", "plasma", "energy", "black hole", "jwst", "gravitational", "cosmology"],
        papers: [
          { title: "High-Density Tokamak Plasma Regime for Fusion Energy", authors: "S. Ding et al.", year: 2024, publisher: "Nature / PubMed", doi: "10.1038/s41586-024-07313-3", url: "https://pubmed.ncbi.nlm.nih.gov/38658758/" },
          { title: "Observation of Gravitational Waves (Binary Black Hole)", authors: "LIGO & Virgo", year: 2016, publisher: "arXiv / APS", doi: "10.1103/PhysRevLett.116.061102", url: "https://arxiv.org/abs/1602.03837" },
        ],
      },
      {
        id: "phys-condensed",
        domainId: "physics",
        name: "Superconductivity & Topological Materials",
        keywords: ["superconductivity", "graphene", "topological", "materials", "pressure", "quantum"],
        papers: [
          { title: "High Pressure and Room Temperature Superconductivity", authors: "L. Gor'kov, V. Kresin", year: 2018, publisher: "arXiv / APS", doi: "10.1103/RevModPhys.90.011001", url: "https://arxiv.org/abs/1802.02296" },
          { title: "Topological Insulators", authors: "M. Z. Hasan, C. L. Kane", year: 2010, publisher: "arXiv / APS", doi: "10.1103/RevModPhys.82.3045", url: "https://arxiv.org/abs/1002.3895" },
        ],
      },
    ],
  },
  {
    id: "chemistry",
    name: "Chemistry & Materials Science",
    shortName: "Chemistry",
    color: "#B45309",
    subdomains: [
      {
        id: "chem-batteries-solar",
        domainId: "chemistry",
        name: "Solid-State Batteries, Solar & MXenes",
        keywords: ["battery", "lithium", "solar", "perovskite", "mxene", "energy", "storage", "thermal"],
        papers: [
          { title: "Building Better Batteries in the Solid State: A Review", authors: "See article page", year: 2019, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6926585/" },
          { title: "Recent Progress in Perovskite Tandem Solar Cells", authors: "See article page", year: 2023, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10305642/" },
          { title: "Exploring MXene Materials in Energy Storage Devices", authors: "See article page", year: 2025, publisher: "ACS", url: "https://pubs.acs.org/amacgu/article/5/6/920/3750159/Exploring-MXene-Materials-in-Energy-Storage" },
        ],
      },
      {
        id: "chem-mof-catalysis",
        domainId: "chemistry",
        name: "MOFs, Hydrogen & Catalysis",
        keywords: ["mof", "co2", "capture", "hydrogen", "catalysis", "carbon", "energy", "graphene"],
        papers: [
          { title: "MOFs for Gas-Solid Reactive CO2 Capture", authors: "McCarthy et al.", year: 2026, publisher: "ACS Catalysis", doi: "10.1021/acscatal.6c05917", url: "https://pubs.acs.org/accacs/article/16/20/19783/5443538/Metal-Organic-Frameworks-for-Gas-Solid-Reactive" },
          { title: "Next-Generation Green Hydrogen Water Splitting", authors: "See article page", year: 2024, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11226619/" },
        ],
      },
      {
        id: "chem-pfas-hydrogels",
        domainId: "chemistry",
        name: "PFAS, Bioplastics & Hydrogels",
        keywords: ["pfas", "water", "biodegradable", "plastic", "hydrogel", "drug", "membrane", "materials"],
        papers: [
          { title: "Degradation of Carbon-Adsorbed PFAS Using Yttrium Ions", authors: "Narayanan et al.", year: 2026, publisher: "ACS ES&T Water", doi: "10.1021/acsestwater.5c01411", url: "https://pubs.acs.org/doi/10.1021/acsestwater.5c01411" },
          { title: "Biodegradable Biobased Polymers (PLA & PHA)", authors: "See article page", year: 2024, publisher: "MDPI", url: "https://www.mdpi.com/2073-4360/16/16/2262" },
        ],
      },
    ],
  },
  {
    id: "engineering",
    name: "Engineering, Robotics & Energy",
    shortName: "Engineering",
    color: "#334155",
    subdomains: [
      {
        id: "eng-robotics-av",
        domainId: "engineering",
        name: "Humanoid Robotics & Autonomous Vehicles",
        keywords: ["robotics", "autonomous", "lidar", "vision", "reinforcement", "agriculture", "control", "sensor"],
        papers: [
          { title: "Real-World Humanoid Locomotion with Reinforcement Learning", authors: "I. Radosavovic et al.", year: 2023, publisher: "arXiv", doi: "10.48550/arXiv.2303.03381", url: "https://arxiv.org/abs/2303.03381" },
          { title: "Enhanced Object Detection via LiDAR-Camera Fusion", authors: "See article page", year: 2024, publisher: "MDPI", url: "https://www.mdpi.com/2032-6653/15/7/297" },
        ],
      },
      {
        id: "eng-energy-ev",
        domainId: "engineering",
        name: "Microgrids, Wind & EV Thermal",
        keywords: ["energy", "microgrid", "wind", "battery", "thermal", "ev", "storage", "climate"],
        papers: [
          { title: "Optimization Strategies for Energy Management in Microgrids", authors: "See article page", year: 2025, publisher: "MDPI", url: "https://www.mdpi.com/1996-1073/18/13/3245" },
          { title: "Thermal Management Systems for Lithium-Ion EV Batteries", authors: "See article page", year: 2025, publisher: "MDPI", url: "https://www.mdpi.com/2032-6653/16/7/346" },
        ],
      },
      {
        id: "eng-twins-water",
        domainId: "engineering",
        name: "Digital Twins, SLM & Desalination",
        keywords: ["digital twin", "additive", "manufacturing", "desalination", "membrane", "water", "structural", "monitoring"],
        papers: [
          { title: "Digital Twins in Industry 4.0 Overview & Review", authors: "See article page", year: 2024, publisher: "MDPI", doi: "10.3390/electronics13122258", url: "https://www.mdpi.com/2079-9292/13/12/2258" },
          { title: "Fouling in Reverse Osmosis Membranes", authors: "See article page", year: 2023, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10102236/" },
        ],
      },
    ],
  },
  {
    id: "economics",
    name: "Economics, Finance & Business",
    shortName: "Econ & Fin",
    color: "#047857",
    subdomains: [
      {
        id: "econ-ai-labor",
        domainId: "economics",
        name: "AI Labor Markets & Supply Chains",
        keywords: ["ai", "labor", "employment", "supply chain", "resilience", "hybrid", "productivity", "automation"],
        papers: [
          { title: "Artificial Intelligence and the Labor Market", authors: "See article page", year: 2025, publisher: "NBER", url: "https://www.nber.org/system/files/working_papers/w33509/revisions/w33509.rev0.pdf" },
          { title: "Enhancing Supply Chain Resilience Through AI", authors: "See article page", year: 2024, publisher: "MDPI", url: "https://www.mdpi.com/2305-6290/8/4/111" },
          { title: "How Hybrid Working From Home Works Out", authors: "N. Bloom et al.", year: 2022, publisher: "NBER / Nature", url: "https://www.nber.org/system/files/working_papers/w30292/w30292.pdf" },
        ],
      },
      {
        id: "econ-defi-cbdc",
        domainId: "economics",
        name: "DeFi, CBDCs & Fintech",
        keywords: ["defi", "cbdc", "blockchain", "finance", "fintech", "systemic", "monetary", "digital"],
        papers: [
          { title: "Systemic Risk in DeFi: Network-Based Fragility Analysis", authors: "S. Zhang et al.", year: 2026, publisher: "arXiv", url: "https://arxiv.org/html/2601.08540v1" },
          { title: "CBDC and the Operational Framework of Monetary Policy", authors: "J. Abad et al.", year: 2023, publisher: "BIS", url: "https://www.bis.org/publications/working-paper-1126-cbdc-and-operational-framework-monetary-policy" },
        ],
      },
      {
        id: "econ-carbon-esg",
        domainId: "economics",
        name: "Carbon Pricing, ESG & Behavioral",
        keywords: ["carbon", "pricing", "climate", "esg", "policy", "behavioral", "nudging", "trade"],
        papers: [
          { title: "Climate Policy and the Economy: Europe's Carbon Pricing", authors: "D. R. Känzig, M. Konradt", year: 2023, publisher: "NBER", doi: "10.3386/w31260", url: "https://www.nber.org/papers/w31260" },
          { title: "The Effectiveness of Nudging: Meta-Analysis", authors: "See article page", year: 2022, publisher: "PNAS", doi: "10.1073/pnas.2107346118", url: "https://www.pnas.org/doi/10.1073/pnas.2107346118" },
        ],
      },
    ],
  },
  {
    id: "social",
    name: "Social Sciences, Ed. & Law",
    shortName: "Social & Law",
    color: "#C2410C",
    subdomains: [
      {
        id: "soc-ai-law",
        domainId: "social",
        name: "AI Act, Bias, Copyright & Privacy",
        keywords: ["ai", "regulation", "law", "fairness", "bias", "privacy", "gdpr", "copyright", "integrity"],
        papers: [
          { title: "EU AI Act: Proactive Framework for AI Regulation", authors: "See article page", year: 2025, publisher: "Oxford UP", doi: "10.1093/ijlit/eaaf028", url: "https://academic.oup.com/ijlit/article/doi/10.1093/ijlit/eaaf028/8404086?rss=1" },
          { title: "Generative AI and Assurance of Academic Integrity", authors: "See article page", year: 2026, publisher: "Frontiers", doi: "10.3389/feduc.2026.1796556", url: "https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2026.1796556/full" },
          { title: "Generative AI Training and Copyright Law", authors: "See article page", year: 2025, publisher: "arXiv", url: "https://arxiv.org/html/2502.15858v1" },
        ],
      },
      {
        id: "soc-media-mental",
        domainId: "social",
        name: "Social Media, Misinfo & Mental Health",
        keywords: ["social", "mental", "health", "misinformation", "polarization", "loneliness", "cognitive", "digital"],
        papers: [
          { title: "Does Social Media Use Increase Depressive Symptoms?", authors: "See article page", year: 2021, publisher: "Frontiers", doi: "10.3389/fpsyt.2021.641934", url: "https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2021.641934/full" },
          { title: "Fake News, Disinformation & Misinformation in Social Media", authors: "See article page", year: 2023, publisher: "NIH / PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9910783/" },
        ],
      },
    ],
  },
  {
    id: "agriculture",
    name: "Agriculture & Food",
    shortName: "Agri & Food",
    color: "#4D7C0F",
    subdomains: [
      {
        id: "agri-ai-precision",
        domainId: "agriculture",
        name: "Precision Ag, Vision & Robotics",
        keywords: ["agriculture", "vision", "detection", "disease", "robotics", "sensor", "yield", "ai"],
        papers: [
          { title: "Deep Learning for Image-Based Plant Disease Detection", authors: "S. P. Mohanty et al.", year: 2016, publisher: "Frontiers", doi: "10.3389/fpls.2016.01419", url: "https://doi.org/10.3389/fpls.2016.01419" },
          { title: "Agricultural Robotics: A Review of the State of the Art", authors: "F. J. A. et al.", year: 2016, publisher: "Biosystems Eng.", doi: "10.1016/j.biosystemseng.2016.06.013", url: "https://doi.org/10.1016/j.biosystemseng.2016.06.013" },
        ],
      },
      {
        id: "agri-soil-food",
        domainId: "agriculture",
        name: "Soil Health, Food Security & Irrigation",
        keywords: ["soil", "food", "carbon", "regenerative", "water", "irrigation", "climate", "biodiversity"],
        papers: [
          { title: "Food Security: Challenge of Feeding 9 Billion People", authors: "Godfray et al.", year: 2010, publisher: "Science", doi: "10.1126/science.1185383", url: "https://doi.org/10.1126/science.1185383" },
          { title: "Soil Health and Sustainability", authors: "R. Lal", year: 2016, publisher: "Soil & Tillage", doi: "10.1016/j.still.2015.10.006", url: "https://doi.org/10.1016/j.still.2015.10.006" },
        ],
      },
    ],
  },
];

export const TOTAL_KNOWLEDGE_SUBDOMAINS = KNOWLEDGE_DOMAINS.reduce(
  (sum, d) => sum + d.subdomains.length,
  0
);

export const TOTAL_KNOWLEDGE_PAPERS = KNOWLEDGE_DOMAINS.reduce(
  (sum, d) => sum + d.subdomains.reduce((s, sd) => s + sd.papers.length, 0),
  0
);
