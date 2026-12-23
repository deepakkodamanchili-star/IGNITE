import type { ProjectState } from "@/types/project";

export const SAMPLE_PROJECT: ProjectState = {
  topic: "AI-assisted decision support for smallholder agriculture",
  lockedResearchQuestion:
    "How do interpretability, data scarcity, and low-resource deployment barriers affect the real-world adoption of AI-assisted decision support systems among smallholder farmers?",
  saturationScore: "Moderate",
  saturationReason:
    "Predictive modeling for crop yields and livestock optimization is well studied, with strong benchmark results in controlled reviews and simulations. However, peer-reviewed empirical evaluations on real smallholder farms—especially in sub-Saharan Africa and low-resource settings with limited labeled data—remain sparse.",
  conflictSummary:
    "Controlled simulation and algorithmic studies report strong technical performance (Zhang et al., 2025; Nyengere et al., 2026), yet design-science and low-resource reviews emphasize that real-world field evidence is largely missing due to data scarcity, missing production logs, cost barriers, and limited model interpretability (Li et al., 2026; Soy, 2024). The gap sits squarely between lab accuracy and farmer-level trust and adoption.",
  papers: [
    {
      id: "https://openalex.org/W4408991255",
      title:
        "Deep reinforcement learning for intelligent decision-making in smallholder beef cattle farming: model innovation and industrial practice",
      authors: ["Xiaodong Zhang", "Pan He", "Chunrong Guo"],
      year: 2025,
      doi: "10.3389/fsufs.2025.1715568",
      abstract:
        "This study addresses the long-standing challenge of decision-making in smallholder beef cattle farming, where reliance on experience often results in low efficiency and limited resilience to risk. We explore the application of deep reinforcement learning (DRL) to develop an intelligent decision support system tailored for beef cattle production. The research first reviews the current adoption of reinforcement learning in agriculture and identifies key factors influencing farmers' decisions. Specifically, eight macro-level state variables—such as production cost, market price, and animal health—together with five micro-level state variables—including land resources and financial capacity—were defined as model inputs. A decision-making model was constructed based on the Deep Q-Network (DQN), incorporating a composite reward function that accounts for baseline state rewards, seasonal adjustments, stability penalties, risk modifiers, and long-term planning incentives. Model training employed epsilon-greedy exploration and experience replay mechanisms. Experimental results demonstrate that after 40 training episodes, the model achieved an average reward of 203.85, while the average loss decreased to 0.557, indicating stable convergence of the learned strategy. In a farmer-level case analysis, the dominant decision action accounted for 71.5% of the outcomes. Sensitivity analysis, combined with local interpretability using LIME and global feature importance via SHAP, revealed that risk preference, livestock health, financial status, and production cost were the most critical determinants of decision outcomes, while seasonal variation and labor availability also played significant roles. These findings confirm that DRL can provide precise decision support for farmers, thereby enhancing resource allocation, management priorities, and overall production resilience.",
      openAccessUrl:
        "https://public-pages-files-2025.frontiersin.org/journals/sustainable-food-systems/articles/10.3389/fsufs.2025.1715568/pdf",
      source: "openalex",
      matrix: {
        methodology:
          "Deep Q-Network (DQN) reinforcement learning with composite reward function, LIME/SHAP interpretability, and sensitivity analysis.",
        datasets:
          "8 macro-level and 5 micro-level farm state variables; simulated farmer-level case data (no external public dataset named).",
        sampleSize:
          "1 farmer-level case analysis; 40 training episodes (broader farm sample size not reported in abstract).",
        keyFinding:
          "Model converged to average reward 203.85 (loss 0.557); dominant action drove 71.5% of outcomes. Risk preference, livestock health, financial status, and cost were top determinants.",
        conclusions:
          "DRL can provide precise decision support for smallholder beef cattle farmers, improving resource allocation, management priorities, and overall production resilience.",
        limitations:
          "Single farmer-level case analysis reported in abstract; multi-farm longitudinal validation is not reported.",
        supportingPassages: [
          "after 40 training episodes, the model achieved an average reward of 203.85, while the average loss decreased to 0.557",
          "These findings confirm that DRL can provide precise decision support for farmers, thereby enhancing resource allocation, management priorities, and overall production resilience.",
        ],
      },
    },
    {
      id: "https://openalex.org/W4419823157",
      title:
        "Maize yield prediction using machine learning: a systematic literature review",
      authors: [
        "Jabulani Nyengere",
        "Frank Tchuwa",
        "Harineck Mayamiko Tholo",
        "Lucius Malalu",
        "Allena Laura Njala",
        "Petros Kachulu",
      ],
      year: 2026,
      doi: "10.3389/frai.2026.1735157",
      abstract:
        "Introduction: Accurate maize yield prediction is critical for food security planning, particularly in sub-Saharan Africa, where maize is essential to national economies and livelihoods. This systematic review assesses the use of machine learning (ML) techniques in maize yield estimation, focusing on the methodologies, predictor variables, and results in peer-reviewed studies. Methods: The review followed the PRISMA 2021 guidelines, synthesizing 81 peer-reviewed studies published between 2014 and 2025. The analysis examined the ML algorithms, predictor variables, evaluation metrics, and methodological gaps identified in these studies. Results: The review found a significant increase in publications after 2021, reflecting growing confidence in the application of ML for agronomic decision-support. Random Forest (49.4%), XGBoost (16.1%), and Support Vector Machines (12.4%) were the most common algorithms, with hybrid deep-learning frameworks showing superior performance. Environmental variables, remote-sensing indices, and soil properties were the most frequently used predictors. RMSE and R2 were the primary evaluation metrics. Discussion: The findings underscore the challenges of data scarcity, limited interpretability, and geographical imbalance in the research, with Africa contributing less than 25% of the studies. There is a need for open-access agricultural data systems, hybrid explainable AI frameworks, and capacity building in computational agronomy to improve the effectiveness of ML applications in maize yield prediction.",
      openAccessUrl:
        "https://public-pages-files-2025.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2026.1735157/pdf",
      source: "openalex",
      matrix: {
        methodology:
          "Systematic literature review following PRISMA 2021 guidelines (2014–2025 literature).",
        datasets:
          "Corpus of 81 peer-reviewed studies (2014–2025) using environmental, remote-sensing, and soil predictors.",
        sampleSize: "81 peer-reviewed studies.",
        keyFinding:
          "Random Forest (49.4%), XGBoost (16.1%), and SVM (12.4%) dominate; hybrid deep-learning models perform best. Africa accounts for under 25% of studies.",
        conclusions:
          "Open-access agricultural data systems, hybrid explainable AI frameworks, and computational agronomy capacity building are needed to strengthen ML maize yield prediction.",
        limitations:
          "Data scarcity, limited model interpretability, and strong geographic imbalance across the reviewed literature.",
        supportingPassages: [
          "Random Forest (49.4%), XGBoost (16.1%), and Support Vector Machines (12.4%) were the most common algorithms",
          "The findings underscore the challenges of data scarcity, limited interpretability, and geographical imbalance in the research, with Africa contributing less than 25% of the studies.",
        ],
      },
    },
    {
      id: "https://openalex.org/W4396728301",
      title:
        "Digital Agriculture for Food Security: AI-Driven Decision Support for Smallholder Farmers",
      authors: ["Aakansha Soy"],
      year: 2024,
      doi: "10.17051/njfsni/02.01.09",
      abstract:
        "The problems of a reduction in food post-harvest losses and maintenance of nutritional quality present a two-fold challenge in the global food systems to guarantee food security and sustainability. It is estimated that about one third of all food generated in the world is lost or spoilt post-harvest because of poor manipulation, substandard storage and obsolete processing procedures. These wastes do not only pose a risk to food availability, but also cause a degradation of sources of nutrition as well as environmental stress. This review critically analyses new post-harvest technologies that are dealing with these challenges by applying to science-driven sustainable approaches. New technologies like non-thermal processing, smart packaging that is realised by nanotechnology, biosensors, and artificial intelligence (AI)-powered monitoring are changing the face of food preservation and supply chain management. These technologies increase the shelf life, preserve essential nutrients, reduce spoilage, and increase resource efficiency and decrease greenhouse emissions. The review critically examines the progress of the cold chain logistics, smart storage systems, and biodegradable packaging in the framework of sustainable food systems. Also, it determines the main research gaps associated with scalability, cost-effectiveness, and implementation under low-resource conditions. Post-harvest innovations can also reach a greater level of food security and nutritional resilience by combining biotechnology, digital solutions, and circular economy. The author ends the paper by highlighting the importance of interdisciplinary cooperation, policy co-ordination and technology transfer systems to attain global food and nutrition security upon sustainable postharvest management.",
      openAccessUrl:
        "https://aasrresearch.com/index.php/NJFSNI/article/download/278/301",
      source: "openalex",
      matrix: {
        methodology: "Critical narrative review of post-harvest and AI monitoring technologies.",
        datasets: "Not specified in supplied text (narrative review).",
        sampleSize: "Not reported in abstract (narrative review).",
        keyFinding:
          "AI-powered monitoring, biosensors, and smart storage can reduce post-harvest spoilage (estimated at ~1/3 of global food) and improve supply chain efficiency.",
        conclusions:
          "Interdisciplinary cooperation, policy coordination, and technology transfer systems are essential to achieve global food and nutrition security through sustainable post-harvest management.",
        limitations:
          "Key unresolved gaps in scalability, cost-effectiveness, and deployment under low-resource smallholder conditions.",
        supportingPassages: [
          "it is estimated that about one third of all food generated in the world is lost or spoilt post-harvest",
          "determines the main research gaps associated with scalability, cost-effectiveness, and implementation under low-resource conditions.",
        ],
      },
    },
    {
      id: "https://openalex.org/W44206012026",
      title:
        "Zhinong AI: A Design-Science Study of an AI-Enabled Agricultural Decision-Support Platform for Smallholder Production",
      authors: ["Zhaoyang Li", "Jiaqi Liu", "Ruijie Zhang"],
      year: 2026,
      doi: "10.48550/arxiv.2606.20601",
      abstract:
        "Artificial intelligence is increasingly moving from single-purpose agricultural recognition tools toward integrated decision-support systems that connect information access, diagnosis, task execution and post-action feedback. This paper presents a design-science case study of the Zhinong AI Agricultural Decision Platform, a farmer-facing system that integrates agricultural information push services, natural-language question answering, image-based crop disease diagnosis, plot and farming-calendar management, workflow orchestration, a Hainan Free Trade Port agricultural service zone and an age-friendly care mode. Based on public project materials, policy context and prior research on smart agriculture, machine learning and design science, the paper constructs a layered system architecture and a closed-loop decision process summarized as sensing, analysis, planning, execution and feedback. It further proposes a function-pain-point mapping matrix, an evaluation indicator system and a governance framework covering data provenance, model risk, expert review, privacy and adoption risk. The study does not claim measured field performance because production logs, controlled user studies and expert-labeled local image datasets were not available at the time of writing. Instead, the contribution is a structured research framework for transforming an AI agricultural prototype into an empirically testable, accountable and localized decision-support infrastructure for smallholder production.",
      openAccessUrl: "https://arxiv.org/pdf/2606.20601",
      source: "openalex",
      matrix: {
        methodology:
          "Design-science case study constructing a layered architecture and closed-loop decision governance framework.",
        datasets:
          "Public project materials, policy context, and prior smart-agriculture literature (no production logs or labeled local image datasets).",
        sampleSize: "Not applicable / no user study or production logs available.",
        keyFinding:
          "Proposes a five-stage closed-loop architecture (sensing, analysis, planning, execution, feedback) plus a governance framework covering data provenance, model risk, and adoption risk.",
        conclusions:
          "Provides a structured framework to turn an AI agricultural prototype into an empirically testable, accountable, and localized decision-support platform for smallholder production.",
        limitations:
          "No measured field performance; lacks controlled user studies, production logs, and expert-labeled local image datasets.",
        supportingPassages: [
          "The study does not claim measured field performance because production logs, controlled user studies and expert-labeled local image datasets were not available",
          "a structured research framework for transforming an AI agricultural prototype into an empirically testable, accountable and localized decision-support infrastructure",
        ],
      },
    },
  ],
  methodology: {
    dataType: "Quantitative",
    goal: "Compare groups",
    sampleSize: "18",
    toolComfort: "Excel",
    recommendedMethod: "Mann-Whitney U test (or Wilcoxon signed-rank test if paired)",
    rationale:
      "With N = 18 smallholder farms comparing adoption outcomes across two groups (e.g., AI-advisory users vs. non-users), parametric t-tests assume approximate normality and are sensitive to small-sample outliers. A non-parametric rank-based test gives valid p-values without requiring normally distributed Likert or yield-gain scores.",
    stepByStepPlan: [
      "Define one primary outcome metric per farm (e.g., perceived trust score on a 1–5 scale or seasonal yield change %).",
      "Check whether the two groups are independent (Mann-Whitney U) or the same 18 farms measured before/after (Wilcoxon signed-rank).",
      "Record median and interquartile range (IQR) instead of relying solely on mean and standard deviation.",
      "Inspect distribution plots and report exact effect size (r = Z / sqrt(N)) alongside the test statistic.",
      "Supplement the small quantitative sample with 3–5 brief post-survey farmer interviews to explain adoption barriers.",
    ],
    pitfalls: [
      "Do not assume normality with N = 18; Shapiro-Wilk has low statistical power at this sample size.",
      "Avoid drawing broad regional conclusions from a single small cohort—frame results as an exploratory pilot.",
      "Do not run multiple unadjusted comparisons across every survey item, which inflates false-positive risk.",
    ],
  },
  draftText:
    "AI-assisted decision support systems are increasingly promoted as practical tools to help smallholder farmers improve resource allocation and resilience. However, recent evidence shows that technical accuracy in controlled environments does not automatically guarantee field adoption. The findings highlight the challenges of data scarcity, limited interpretability, and regional imbalance in the research, with Africa contributing less than 25% of the studies. Recent pilot trials in northern Europe also suggest that smartphone dashboards completely eliminated fertilizer waste within two weeks (Smith et al., 2024).\n\nSeparately, the rapid growth of cryptocurrency mining has placed new demands on municipal electricity grids around the world. Retail merchants who accept decentralized digital tokens often face unpredictable transaction fees and volatile exchange rates during peak trading hours, making traditional point-of-sale accounting far simpler for small urban cafes.",
};
