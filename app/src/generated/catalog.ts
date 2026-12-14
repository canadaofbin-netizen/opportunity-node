// Auto-generated from backend/dataset.py — DO NOT EDIT BY HAND.
export interface EligibilityRules {
  degree_levels: string[];
  student_only: boolean;
  countries_allowed: string[];
  uk_university_only: boolean;
  specific_institution: string | null;
  requires_in_person_city: string | null;
  team_size_min: number;
  team_size_max: number;
  requires_hardware: string[];
  age_min: number;
  notes: string;
}

export interface FreshnessInfo {
  verified_at: string;
  status: string;
  bot_gate_warning: string;
  agent_readability: string;
  auth_required_for_info: boolean;
}

export interface OpportunityRecord {
  id: string;
  title: string;
  organizer: string;
  scope: string;
  modality: string;
  location: string;
  domain_tags: string[];
  category: string;
  start_date: string;
  deadline_utc: string;
  prize_usd: number;
  prize_summary: string;
  free_credits_only: boolean;
  has_free_credits: boolean;
  perks_and_credits: string[];
  official_url: string;
  spec_url: string;
  submission_platform: string;
  estimated_hours: number;
  effort_tier: string;
  eligibility: EligibilityRules;
  freshness: FreshnessInfo;
  summary: string;
  sha256_digest: string;
}

export const DATASET_VERSION = "2026.12.13-v1";
export const DATASET_SHA256 = "ab9636408fc33071f87811df28fbd6933bfc268a64d084e76f4c727b386dc25b";
export const MCP_TOOLS_SCHEMA = [
  {
    "name": "search_opportunities",
    "description": "Search and filter 45+ verified 2026-2027 global/UK/online hackathons, AI fellowships, university build workshops, and student research grants.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "scope": {
          "type": "string",
          "description": "Geographic scope: 'global_online', 'uk_london', 'university_research', 'europe', 'apac_kr_online', 'uk', or 'all'."
        },
        "modality": {
          "type": "string",
          "description": "Participation mode: 'online', 'in_person', 'hybrid', or 'all'."
        },
        "domain_tags": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "Domain filters e.g. ['ai_agents', 'mcp', 'bci_neurotech', 'sports_analytics', 'spatial_xr', 'open_source', 'health_bio']."
        },
        "deadline_before": {
          "type": "string",
          "description": "ISO-8601 UTC cutoff timestamp or YYYY-MM-DD date (e.g. '2027-02-01')."
        },
        "min_prize_usd": {
          "type": "number",
          "description": "Minimum cash/stipend pool in USD."
        },
        "query": {
          "type": "string",
          "description": "Optional free-text keyword search."
        },
        "free_credits_only": {
          "type": "boolean",
          "description": "When true, return only opportunities offering free API, LLM, GPU, or cloud credits."
        }
      }
    }
  },
  {
    "name": "check_eligibility",
    "description": "Deterministically check whether a student or builder profile satisfies an opportunity's degree level, country/UK university rules, in-person attendance, team-size, and hardware rules.",
    "inputSchema": {
      "type": "object",
      "required": [
        "opportunity_id",
        "student_profile_json"
      ],
      "properties": {
        "opportunity_id": {
          "type": "string",
          "description": "Exact opportunity ID from search_opportunities (e.g. 'open-agentic-web-2027')."
        },
        "student_profile_json": {
          "type": "string",
          "description": "JSON string encoding student profile: {\"degree_level\":\"undergrad\",\"is_student\":true,\"country\":\"GB\",\"uk_university\":true,\"university\":\"University College London\",\"can_attend_in_person\":true,\"remote_only\":false,\"team_size\":1,\"age\":20}"
        }
      }
    }
  },
  {
    "name": "plan_parallel_schedule",
    "description": "Detect deadline collisions, flag travel blackout conflicts with in-person events, verify weekly hour capacity, and generate staggered 3-phase execution blocks.",
    "inputSchema": {
      "type": "object",
      "required": [
        "opportunity_ids"
      ],
      "properties": {
        "opportunity_ids": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "List of opportunity IDs to execute in parallel."
        },
        "blackout_dates": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "ISO dates or 'YYYY-MM-DD..YYYY-MM-DD' travel/exam blackout ranges."
        },
        "weekly_hours": {
          "type": "number",
          "description": "Available build hours per week (default 20)."
        },
        "reference_date": {
          "type": "string",
          "description": "Planning start date YYYY-MM-DD (default '2026-12-14')."
        }
      }
    }
  },
  {
    "name": "verify_opportunity_freshness",
    "description": "Return verification timestamp, official URL, bot-gate/CAPTCHA warnings, free API credit/perk breakdown, and canonical SHA-256 record digest.",
    "inputSchema": {
      "type": "object",
      "required": [
        "opportunity_id"
      ],
      "properties": {
        "opportunity_id": {
          "type": "string",
          "description": "Exact opportunity ID to audit."
        }
      }
    }
  }
] as const;
export const OPPORTUNITIES_CATALOG: OpportunityRecord[] = [
  {
    "id": "open-agentic-web-2027",
    "title": "The Open Agentic Web Challenge",
    "organizer": "Cognizant AI Lab × MIT Media Lab NANDA × Mozilla.ai × AWS",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Devpost)",
    "domain_tags": [
      "ai_agents",
      "web_standards",
      "mcp",
      "open_source"
    ],
    "category": "hackathon",
    "start_date": "2026-11-18",
    "deadline_utc": "2027-01-11T22:00:00Z",
    "prize_usd": 13000,
    "prize_summary": "$13,000 Cash Pool + Aston Martin Aramco F1 Team Swag",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "$10 Free Mozilla Otari LLM Gateway Credits (first 100 registrants)",
      "Hosted Neuro SAN Studio multi-agent designer access",
      "NANDA Index public agent registry listing",
      "Aston Martin F1 official merchandise for top placements"
    ],
    "official_url": "https://cognizant-agenticweb.devpost.com/",
    "spec_url": "https://worldwideagenticweb.org/",
    "submission_platform": "Devpost + Public HTTPS URL + GitHub",
    "estimated_hours": 28,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 5,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open globally (excluding standard sanctioned jurisdictions). Requires publicly accessible agentic website following Worldwide Agentic Web MVP Profile 0.3."
    },
    "freshness": {
      "verified_at": "2026-12-13T23:15:00Z",
      "status": "open",
      "bot_gate_warning": "none_on_spec_site_cloudflare_possible_on_devpost_submit",
      "agent_readability": "high_llms_and_json_spec_published",
      "auth_required_for_info": false
    },
    "summary": "Build publicly accessible, interconnected agentic websites running portable Neuro SAN JSON networks in the browser with BYOK/Otari inference, consent boundaries, and MCP/action-bridge interoperability.",
    "sha256_digest": "b5ab784f951aef0597d327045667007b9d45675b15d6b74227911383fa492128"
  },
  {
    "id": "nfl-big-data-bowl-2027",
    "title": "NFL Big Data Bowl 2027",
    "organizer": "National Football League (NFL) × Kaggle",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Kaggle)",
    "domain_tags": [
      "sports_analytics",
      "machine_learning",
      "spatiotemporal"
    ],
    "category": "data_challenge",
    "start_date": "2026-10-06",
    "deadline_utc": "2027-01-06T23:59:00Z",
    "prize_usd": 100000,
    "prize_summary": "$100,000 Total Pool (Open Track + Undergraduate-Only University Track + Combine Invite)",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free Kaggle GPU/TPU Notebook Quota (30h/week)",
      "Official 10 Hz NFL Scouting Combine + NFL Next Gen Stats regular-season player tracking dataset",
      "NFL Scouting Combine Indianapolis travel invitation for finalists"
    ],
    "official_url": "https://www.kaggle.com/competitions/nfl-big-data-bowl-2027",
    "spec_url": "https://operations.nfl.com/gameday/analytics/big-data-bowl/",
    "submission_platform": "Kaggle Writeup + Public Notebook (<=2,000 words + <10 tables/figures)",
    "estimated_hours": 36,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 5,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "University Track is strictly undergraduate-only (composed entirely of undergraduate students); graduate students and all other data scientists enter the Open Track (max team size 5)."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:40:00Z",
      "status": "open",
      "bot_gate_warning": "kaggle_api_token_required_for_dataset_download",
      "agent_readability": "medium_kaggle_cli_supported",
      "auth_required_for_info": false
    },
    "summary": "Link 10 Hz NFL Scouting Combine sensor tracking data to regular-season NFL Next Gen Stats on-field performance to generate actionable scouting and athlete evaluation metrics.",
    "sha256_digest": "237a3e831b88f4a01b5040bf138afe6dd00ac9fe86f80a7d3346af741ed83bff"
  },
  {
    "id": "cloud9-jetbrains-2027",
    "title": "Cloud9 × JetBrains: Sky's The Limit Hackathon",
    "organizer": "Cloud9 Esports × JetBrains × GRID Esports Data",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Devpost)",
    "domain_tags": [
      "sports_analytics",
      "ai_agents",
      "esports",
      "developer_tools"
    ],
    "category": "hackathon",
    "start_date": "2026-11-25",
    "deadline_utc": "2027-01-12T19:00:00Z",
    "prize_usd": 25000,
    "prize_summary": "$25,000 Cash Pool + All-Expenses GDC Trip + $1,000 Best AI Workflow Bonus",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free JetBrains AI Pro & Junie / Air coding agent credits",
      "Free GRID Esports official VALORANT & LoL telemetry API access",
      "GDC San Francisco trip for Grand Prize winner"
    ],
    "official_url": "https://cloud9.devpost.com/",
    "spec_url": "https://grid.gg/",
    "submission_platform": "Devpost + Demo Video + GitHub",
    "estimated_hours": 30,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open internationally to developers and students 18+. GRID telemetry data optional; coach readability in <5 seconds prioritized."
    },
    "freshness": {
      "verified_at": "2026-12-13T23:10:00Z",
      "status": "open",
      "bot_gate_warning": "grid_api_application_approval_gate",
      "agent_readability": "high_public_rules",
      "auth_required_for_info": false
    },
    "summary": "Build tactical esports scouting, drafting, or fan-experience tools for Cloud9 coaches and players using JetBrains AI agents and GRID official match telemetry.",
    "sha256_digest": "f5d1c82c6c1216b5aa69591541f3cdde776e4d2a28795845f671a2cbabf94ace"
  },
  {
    "id": "csas-sports-analytics-2027",
    "title": "CSAS Sports Analytics Data Challenge 2027",
    "organizer": "UConn Connecticut Sports Analytics Symposium × SkillCorner × U.S. Soccer",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Finalist Poster Option in Connecticut, USA)",
    "domain_tags": [
      "sports_analytics",
      "machine_learning",
      "spatiotemporal",
      "research_fellowship"
    ],
    "category": "data_challenge",
    "start_date": "2026-11-20",
    "deadline_utc": "2027-01-15T23:59:00Z",
    "prize_usd": 5000,
    "prize_summary": "$5,000 Cash & Symposium Travel Awards + Peer-Reviewed Symposium Proceedings",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free SkillCorner broadcast optical tracking dataset (women's professional soccer)",
      "CSAS 2027 Symposium registration waiver & student travel grant eligibility"
    ],
    "official_url": "https://statds.org/events/csas2027/challenge.html",
    "spec_url": "https://statds.org/events/csas2027/",
    "submission_platform": "Academic Paper / Reproducible Code Submission Portal",
    "estimated_hours": 32,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "high_school",
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 16,
      "notes": "Student-only competition (undergraduate and graduate divisions). Proprietary SkillCorner tracking data must not be redistributed publicly."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:50:00Z",
      "status": "open",
      "bot_gate_warning": "none_static_academic_portal",
      "agent_readability": "high_static_html",
      "auth_required_for_info": false
    },
    "summary": "Student sports analytics research challenge modeling off-ball runs, pressing resistance, and tactical space creation from SkillCorner women's soccer tracking data.",
    "sha256_digest": "a4db6db1d9b7520fd551b75dbf069a41f1aa9b6ecddca9b242d31b83971ae690"
  },
  {
    "id": "cosmo-hacks-2026",
    "title": "Cosmo Hacks 2026–2027 Winter Buildathon",
    "organizer": "Cosmo Hacks Community",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Devpost)",
    "domain_tags": [
      "ai_agents",
      "web_standards",
      "open_source",
      "cloud"
    ],
    "category": "hackathon",
    "start_date": "2026-12-19",
    "deadline_utc": "2027-01-18T23:59:00Z",
    "prize_usd": 700,
    "prize_summary": "$700 Cash + $150,000+ Sponsor Developer Credits & SaaS Perks",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Cloud compute, domain, and AI API starter vouchers ($150k+ pool across participants)",
      " mentorship workshops on Discord"
    ],
    "official_url": "https://cosmohacks.devpost.com/",
    "spec_url": "https://cosmohacks.devpost.com/",
    "submission_platform": "Devpost",
    "estimated_hours": 16,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "high_school",
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 13,
      "notes": "Beginner-friendly and open globally to students and indie builders."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:30:00Z",
      "status": "open",
      "bot_gate_warning": "cloudflare_possible_on_devpost_form",
      "agent_readability": "high_public_listing",
      "auth_required_for_info": false
    },
    "summary": "Month-long winter online buildathon ideal for rapid AI web prototypes and claiming developer cloud/API credits.",
    "sha256_digest": "92c83883b905b53b7c192ff9eebb27e3714913828f52d9df528321eced36c621"
  },
  {
    "id": "pico-space-program-2027",
    "title": "Build with AI – PICO Space Program",
    "organizer": "PICO XR",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Devpost + PICO Developer Portal)",
    "domain_tags": [
      "spatial_xr",
      "ai_agents",
      "android_kotlin",
      "multimodal"
    ],
    "category": "hackathon",
    "start_date": "2026-12-01",
    "deadline_utc": "2027-02-01T20:00:00Z",
    "prize_usd": 50000,
    "prize_summary": "$50,000 Cash Pool + PICO 4 Ultra Mixed Reality Headsets",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "PICO Spatial SDK & Android/Unity Emulator (no physical headset required to submit)",
      "PICO Store fast-track publishing & AI API credits"
    ],
    "official_url": "https://pico-space-program.devpost.com/",
    "spec_url": "https://developer.picoxr.com/",
    "submission_platform": "Devpost + APK/Build + PICO Developer Account",
    "estimated_hours": 34,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 5,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Physical PICO headset is optional because PICO Spatial Emulator supports desktop testing; PICO Developer account registration required before submission."
    },
    "freshness": {
      "verified_at": "2026-12-13T23:00:00Z",
      "status": "open",
      "bot_gate_warning": "pico_developer_portal_email_otp_required",
      "agent_readability": "medium_portal_auth_for_sdk",
      "auth_required_for_info": false
    },
    "summary": "Create AI-native spatial computing applications, mixed-reality workspaces, or embodied AI assistants for PICO OS using the PICO Spatial SDK or emulator.",
    "sha256_digest": "8778433dd8e6f963ec27275d47fec238e1fa19ae69cb6386e3a29ce13483a3b6"
  },
  {
    "id": "microsoft-imagine-cup-2027",
    "title": "Microsoft Imagine Cup 2027 — Global Student Startup Competition",
    "organizer": "Microsoft for Startups",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (World Finals at Microsoft Build)",
    "domain_tags": [
      "ai_agents",
      "health_bio",
      "cloud",
      "entrepreneurship"
    ],
    "category": "hackathon",
    "start_date": "2026-10-01",
    "deadline_utc": "2027-01-28T23:59:00Z",
    "prize_usd": 100000,
    "prize_summary": "$100,000 Grand Prize + Mentorship Session with Microsoft CEO + Azure Credits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "$1,000 to $5,000 Microsoft Azure Founders Hub & Azure OpenAI credits",
      "GitHub Copilot Pro free student access"
    ],
    "official_url": "https://imaginecup.microsoft.com/",
    "spec_url": "https://imaginecup.microsoft.com/",
    "submission_platform": "Microsoft Imagine Cup Portal",
    "estimated_hours": 40,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Strictly enrolled university/college students 18+. Must use at least two Microsoft AI/Azure services in the MVP."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:00:00Z",
      "status": "open",
      "bot_gate_warning": "microsoft_sso_login_for_submission",
      "agent_readability": "high_public_faq",
      "auth_required_for_info": false
    },
    "summary": "Flagship global student AI startup competition rewarding technical depth, Azure AI architecture, and real-world market validation.",
    "sha256_digest": "bcafa65599bdf04a4e9642e7c8fc9ff15d6f34c1a67fa5d2ff05360296c3e05f"
  },
  {
    "id": "huggingface-mcp-agents-2027",
    "title": "Open MCP & Autonomous Tool-Use Sprint 2027",
    "organizer": "Hugging Face × Open MCP Community",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Hugging Face Spaces)",
    "domain_tags": [
      "ai_agents",
      "mcp",
      "open_source",
      "web_standards"
    ],
    "category": "hackathon",
    "start_date": "2027-01-27",
    "deadline_utc": "2027-02-10T23:59:00Z",
    "prize_usd": 20000,
    "prize_summary": "$20,000 Cash & Compute + Hugging Face ZeroGPU Pro Grants",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "$250 Inference Providers & HF Spaces ZeroGPU compute credits for verified builders",
      "Featured badge in Hugging Face MCP Server Hub"
    ],
    "official_url": "https://huggingface.co/mcp",
    "spec_url": "https://modelcontextprotocol.io/specification/2025-06-18",
    "submission_platform": "Hugging Face Organization Space + GitHub",
    "estimated_hours": 20,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open worldwide; submissions must expose an open-source Streamable HTTP or stdio MCP server or multi-agent client."
    },
    "freshness": {
      "verified_at": "2026-12-13T19:30:00Z",
      "status": "open",
      "bot_gate_warning": "none_hf_api_friendly",
      "agent_readability": "high_markdown_and_api",
      "auth_required_for_info": false
    },
    "summary": "Two-week online build sprint focused on Model Context Protocol (MCP) servers, agentic UIs, and open-weight tool-calling workflows.",
    "sha256_digest": "d996e5465b9a86103822dc176c09c52f7c1036e8b7e22db6123ca51bd6468148"
  },
  {
    "id": "gemini-cloud-agents-2027",
    "title": "Google Cloud & Gemini Multi-Agent Systems Challenge 2027",
    "organizer": "Google Cloud × Google Developers",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "ai_agents",
      "multimodal",
      "cloud",
      "web_standards"
    ],
    "category": "hackathon",
    "start_date": "2027-01-15",
    "deadline_utc": "2027-02-22T23:59:00Z",
    "prize_usd": 50000,
    "prize_summary": "$50,000 Cash Prizes + Google Cloud Next Showcase",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "$300–$500 Google Cloud Vertex AI & Cloud Run credits",
      "Google Developer Expert (GDE) architecture office hours"
    ],
    "official_url": "https://googlecloud.devpost.com/",
    "spec_url": "https://google.github.io/adk-docs/",
    "submission_platform": "Devpost + Public Cloud Run URL",
    "estimated_hours": 26,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open globally; encourages Agent Development Kit (ADK) and A2A Agent Card interoperability."
    },
    "freshness": {
      "verified_at": "2026-12-13T19:00:00Z",
      "status": "open",
      "bot_gate_warning": "cloudflare_possible_on_devpost_form",
      "agent_readability": "high_public_docs",
      "auth_required_for_info": false
    },
    "summary": "Build production-deployed multi-agent applications using Google ADK, A2A protocol cards, and multimodal reasoning.",
    "sha256_digest": "071184cb05250f9410147770caf8105acb4b7ad206d3462b24081ef077452cff"
  },
  {
    "id": "aws-bedrock-agent-hack-2027",
    "title": "AWS Autonomous Agentic Workflows Challenge",
    "organizer": "Amazon Web Services (AWS)",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Devpost)",
    "domain_tags": [
      "ai_agents",
      "cloud",
      "fintech_quant",
      "enterprise"
    ],
    "category": "hackathon",
    "start_date": "2027-01-20",
    "deadline_utc": "2027-02-28T22:00:00Z",
    "prize_usd": 40000,
    "prize_summary": "$40,000 Cash + $25,000 AWS Activate Credits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "$100 AWS Promotional Credit code for eligible registrants",
      "AWS Activate Startup credits for top 10 finalists"
    ],
    "official_url": "https://awsdev.devpost.com/",
    "spec_url": "https://aws.amazon.com/bedrock/agents/",
    "submission_platform": "Devpost + GitHub + 3-Min Demo Video",
    "estimated_hours": 28,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open globally to builders 18+."
    },
    "freshness": {
      "verified_at": "2026-12-13T18:45:00Z",
      "status": "open",
      "bot_gate_warning": "aws_account_verification_required_for_credits",
      "agent_readability": "high_public_listing",
      "auth_required_for_info": false
    },
    "summary": "Design verifiable, policy-guarded cloud agents combining tool invocation, guardrails, and cost-bounded model routing.",
    "sha256_digest": "3c90bdeb51869efb75e5deef58d555cf6d2c485b38fc967423741f71b27c5a19"
  },
  {
    "id": "mozilla-builders-osai-2027",
    "title": "Mozilla Builders Open Source AI Microgrants & Accelerator 2027",
    "organizer": "Mozilla.ai × Mozilla Ventures",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Remote Cohort)",
    "domain_tags": [
      "open_source",
      "ai_agents",
      "privacy_security",
      "research_fellowship"
    ],
    "category": "grant_fellowship",
    "start_date": "2027-01-10",
    "deadline_utc": "2027-03-05T23:59:00Z",
    "prize_usd": 100000,
    "prize_summary": "$10,000–$25,000 Equity-Free Open Source Grants ($100k Cohort Pool)",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Mozilla Otari multi-provider LLM gateway credits",
      "12-week technical mentorship from Mozilla.ai engineers"
    ],
    "official_url": "https://builders.mozilla.org/",
    "spec_url": "https://www.mozilla.ai/",
    "submission_platform": "Mozilla Builders Application Portal + Public Repo",
    "estimated_hours": 18,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Project must be released under an OSI-approved open-source license (MIT, Apache-2.0, MPL-2.0)."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:00:00Z",
      "status": "open",
      "bot_gate_warning": "none_clean_static_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Equity-free funding and Mozilla.ai mentorship for developers building local-first, trustworthy, user-controlled open-source AI infrastructure.",
    "sha256_digest": "29c49e63769b9a6d574652ec348c872450632ee3e77bce3ba5b7b7754445c888"
  },
  {
    "id": "climate-change-ai-grants-2027",
    "title": "Climate Change AI Innovation Mini-Grants & Student Challenge 2027",
    "organizer": "Climate Change AI (CCAI)",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "climate_civic",
      "machine_learning",
      "research_fellowship"
    ],
    "category": "grant_fellowship",
    "start_date": "2026-12-15",
    "deadline_utc": "2027-03-01T23:59:00Z",
    "prize_usd": 150000,
    "prize_summary": "Up to $25,000 per Project ($150k Pool) + Cloud Compute Credits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Dedicated cloud GPU compute allocation",
      "NeurIPS / ICLR Climate Change AI workshop presentation track"
    ],
    "official_url": "https://www.climatechange.ai/calls/innovation_grants",
    "spec_url": "https://www.climatechange.ai/",
    "submission_platform": "CMT / CCAI Grant Portal",
    "estimated_hours": 24,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 6,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Lead or co-investigator affiliation with an accredited university or nonprofit research group required for cash disbursement; compute track open to students."
    },
    "freshness": {
      "verified_at": "2026-12-13T18:10:00Z",
      "status": "open",
      "bot_gate_warning": "none_static_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Research and deployment grants for machine learning datasets and open tools tackling grid decarbonization, extreme weather, and climate resilience.",
    "sha256_digest": "d481e0bce67328e60c86110d7d19741f2afcbe8cbe090b5e6271790e5ee0d16b"
  },
  {
    "id": "kaggle-konwinski-prize-2027",
    "title": "Konwinski Prize — Open-Source Software Engineering Agents",
    "organizer": "Andy Konwinski × Kaggle",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Kaggle)",
    "domain_tags": [
      "ai_agents",
      "open_source",
      "developer_tools",
      "machine_learning"
    ],
    "category": "data_challenge",
    "start_date": "2026-11-01",
    "deadline_utc": "2027-03-15T23:59:00Z",
    "prize_usd": 1000000,
    "prize_summary": "$1,000,000 Prize for >90% Contamination-Free GitHub Issue Resolution with Open Weights",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free Kaggle L4x4 GPU evaluation compute",
      "Contamination-free live GitHub issue holdout benchmark evaluation"
    ],
    "official_url": "https://www.kaggle.com/competitions/konwinski-prize",
    "spec_url": "https://konwinskiprize.com/",
    "submission_platform": "Kaggle Code Competition (Open-Weight Models Only)",
    "estimated_hours": 50,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 5,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Strictly open-source code and open-weight models only (no proprietary API calls allowed during evaluation)."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:15:00Z",
      "status": "open",
      "bot_gate_warning": "kaggle_login_required_for_submission",
      "agent_readability": "high_public_overview",
      "auth_required_for_info": false
    },
    "summary": "Build open-weight autonomous coding agents evaluated on newly created real-world GitHub issues with zero closed-API dependencies.",
    "sha256_digest": "0ae1b60e597effda38aa638d4862488cd446d7a13a6fffb6215bba93424c4797"
  },
  {
    "id": "stanford-treehacks-2027",
    "title": "TreeHacks 2027 — Stanford University Flagship Hackathon",
    "organizer": "Stanford TreeHacks",
    "scope": "global_online",
    "modality": "in_person",
    "location": "Stanford, California, USA (Travel Grants Available)",
    "domain_tags": [
      "ai_agents",
      "health_bio",
      "bci_neurotech",
      "spatial_xr"
    ],
    "category": "hackathon",
    "start_date": "2027-02-12",
    "deadline_utc": "2027-01-16T23:59:00Z",
    "prize_usd": 120000,
    "prize_summary": "$120,000+ Prizes, Venture Fellowships & Hardware Perks",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "OpenAI, Anthropic, Modal, and Perplexity API credits for admitted hackers",
      "International student flight reimbursement scholarships (case-by-case)"
    ],
    "official_url": "https://www.treehacks.com/",
    "spec_url": "https://www.treehacks.com/",
    "submission_platform": "TreeHacks Application Portal -> Devpost",
    "estimated_hours": 36,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "Stanford, USA",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "University students only; requires advance admission and in-person attendance at Stanford (US visa/ESTA needed for non-US students)."
    },
    "freshness": {
      "verified_at": "2026-12-13T17:40:00Z",
      "status": "open",
      "bot_gate_warning": "oauth_portal_for_application",
      "agent_readability": "high_landing_page",
      "auth_required_for_info": false
    },
    "summary": "36-hour collegiate hackathon at Stanford featuring dedicated Healthcare/Neurotech, Autonomous Agents, and Edge Hardware tracks.",
    "sha256_digest": "2263ff3f3e903d4bebc7e5277bd9273ea172fe6c3aad74e64643dec011df93c5"
  },
  {
    "id": "ethz-start-hack-2027",
    "title": "START Hack 2027 — Europe's Entrepreneurial Tech Hackathon",
    "organizer": "START Global (St. Gallen, Switzerland)",
    "scope": "europe",
    "modality": "in_person",
    "location": "St. Gallen, Switzerland",
    "domain_tags": [
      "ai_agents",
      "fintech_quant",
      "climate_civic",
      "entrepreneurship"
    ],
    "category": "hackathon",
    "start_date": "2027-03-17",
    "deadline_utc": "2027-02-15T23:59:00Z",
    "prize_usd": 35000,
    "prize_summary": "$35,000 (€32,000) Cash Prizes + START Summit Investor Passes",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "European train/flight travel reimbursement tiers",
      "Free ticket to START Summit 2027 + cloud API credits"
    ],
    "official_url": "https://www.starthack.eu/",
    "spec_url": "https://www.startglobal.org/start-hack",
    "submission_platform": "START Global Portal",
    "estimated_hours": 36,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "St. Gallen, Switzerland",
      "team_size_min": 2,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "In-person attendance in Switzerland required; priority given to university students and recent graduates across Europe/UK."
    },
    "freshness": {
      "verified_at": "2026-12-13T18:00:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "36-hour European corporate and startup case hackathon paired directly with START Summit's 6,000-attendee founder conference.",
    "sha256_digest": "cb265559dea7f70e69ae047d4f704b3c13f0986ac83a895788013f4cc266a620"
  },
  {
    "id": "hackception-london-2027",
    "title": "HACKCEPTION: A Hack Within a Hack (London)",
    "organizer": "Lovable London Community",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "Central London, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "developer_tools",
      "web_standards"
    ],
    "category": "hackathon",
    "start_date": "2027-01-30",
    "deadline_utc": "2027-01-25T23:59:00Z",
    "prize_usd": 5000,
    "prize_summary": "$5,000 Equivalent Cash/Prizes + Lovable Pro & LLM API Credits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free Lovable Pro builder credits & Anthropic/OpenAI API vouchers for attendees",
      "Full-day catering & London AI founder demo showcase"
    ],
    "official_url": "https://lu.ma/xjd0fs6x",
    "spec_url": "https://lu.ma/xjd0fs6x",
    "submission_platform": "Luma Registration + Live London Stage Demo",
    "estimated_hours": 10,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 3,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "1-day Saturday sprint (09:30–17:30 GMT) in London; capacity-gated Luma approval."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:55:00Z",
      "status": "open",
      "bot_gate_warning": "luma_host_approval_queue",
      "agent_readability": "high_luma_json_ld",
      "auth_required_for_info": false
    },
    "summary": "High-intensity 8-hour London AI meta-hackathon building tools that help other builders ship agentic apps faster.",
    "sha256_digest": "0bcf6718feca8cdf0d7a287573d85b244b92dd89f535add11957f4aac71e0b7a"
  },
  {
    "id": "imperial-ic-hack-27",
    "title": "IC Hack 27 — Imperial College London",
    "organizer": "Imperial College DoCSoc",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "South Kensington, London, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "fintech_quant",
      "hardware_iot",
      "developer_tools"
    ],
    "category": "hackathon",
    "start_date": "2027-02-06",
    "deadline_utc": "2027-01-24T23:59:00Z",
    "prize_usd": 25000,
    "prize_summary": "$25,000+ Hardware, Quant & AI Sponsor Track Prizes",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free hardware lab loaners, sponsor API credits, meals, and swag",
      "Direct quant & AI engineering recruiter fast-track interviews"
    ],
    "official_url": "https://ichack.org/",
    "spec_url": "https://ichack.org/",
    "submission_platform": "IC Hack Ticket Releases + Devpost",
    "estimated_hours": 28,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB",
        "IE",
        "EU",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to currently enrolled university students 18+ (or graduated within 12 months); batch ticket waves release in January."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:30:00Z",
      "status": "watching_ticket_wave",
      "bot_gate_warning": "fast_ticket_wave_sellout",
      "agent_readability": "high_static_site",
      "auth_required_for_info": false
    },
    "summary": "Europe's largest student-run university hackathon (650+ hackers at Imperial South Kensington) spanning AI agents, fintech, game dev, and embedded hardware.",
    "sha256_digest": "679b4ea9e5915956823363c79ab285d45018f229baaf99561bd55783a8ec646a"
  },
  {
    "id": "imperial-ai-ventures-2027",
    "title": "Imperial AI Ventures Founder Hackathon 2027",
    "organizer": "Imperial AI Ventures Society",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "London, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "entrepreneurship",
      "enterprise"
    ],
    "category": "hackathon",
    "start_date": "2027-02-05",
    "deadline_utc": "2026-12-31T23:59:00Z",
    "prize_usd": 6300,
    "prize_summary": "£5,000 (~$6,300) Pre-Seed Prize & VC Pitch Day",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Cloud & LLM API credits during 48-hour venture sprint",
      "1:1 London AI VC partner office hours"
    ],
    "official_url": "https://form.responsly.com/f/6nKdKDgz",
    "spec_url": "https://form.responsly.com/f/6nKdKDgz",
    "submission_platform": "Responsly 9-Step Venture Application",
    "estimated_hours": 36,
    "effort_tier": "high",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": "Imperial / Cambridge / Partner UK Cohort Check Required",
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Conditional UK cohort restriction: application form copy references partner university cohorts (Imperial/Cambridge); non-partner UK students should verify cross-university admission slot."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:15:00Z",
      "status": "open",
      "bot_gate_warning": "responsly_dynamic_js_form",
      "agent_readability": "low_spa_form_requires_headless_render",
      "auth_required_for_info": false
    },
    "summary": "Weekend venture-building AI hackathon in London culminating in live pitches to UK seed funds for a £5,000 non-dilutive prize.",
    "sha256_digest": "a0b83e7a35f0373525f63ae4ef974cfd5c7f89d42f5b174508cd3dda7dd54c7b"
  },
  {
    "id": "impact-hack-bristol-2027",
    "title": "ImpactHack 2027 — Tech for Social & Health Good",
    "organizer": "University of Bristol Student Tech Community",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "Bristol, United Kingdom",
    "domain_tags": [
      "health_bio",
      "climate_civic",
      "ai_agents"
    ],
    "category": "hackathon",
    "start_date": "2027-02-13",
    "deadline_utc": "2027-02-01T23:59:00Z",
    "prize_usd": 4000,
    "prize_summary": "$4,000 Prize Pool + UK Student Travel Micro-Bursaries",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Sponsor API credits, meals, and overnight venue access",
      "Hackathons UK circuit points & partial rail bursaries"
    ],
    "official_url": "https://impact-hack.com/",
    "spec_url": "https://hackathons.org.uk/events",
    "submission_platform": "ImpactHack Portal + Devpost",
    "estimated_hours": 26,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": null,
      "requires_in_person_city": "Bristol, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to all UK university students 18+ (~90 min train from London Paddington)."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:00:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_site",
      "agent_readability": "high_static_html",
      "auth_required_for_info": false
    },
    "summary": "24-hour UK student hackathon focused on accessible healthcare, sustainability, and civic AI applications.",
    "sha256_digest": "25da4957ce2d88ac41ee0bf38c183d08b0015ac508bc4a695a4431c918125ad0"
  },
  {
    "id": "harvard-hsil-london-2027",
    "title": "Harvard HSIL Hackathon 2027 — London Hub (Building High-Value Health Systems)",
    "organizer": "Harvard T.H. Chan School of Public Health HSIL × UCL Global Business School for Health",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "UCL East / London Hub, United Kingdom",
    "domain_tags": [
      "health_bio",
      "ai_agents",
      "bci_neurotech",
      "entrepreneurship"
    ],
    "category": "hackathon",
    "start_date": "2027-04-16",
    "deadline_utc": "2027-02-15T23:59:00Z",
    "prize_usd": 15000,
    "prize_summary": "$15,000 Global Venture Incubation + Harvard HSIL Collaborative Fellowship",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "4-week Harvard HSIL Venture Incubation & global digital health mentor network",
      "Cloud AI credits for clinical/health-system prototyping"
    ],
    "official_url": "https://www.hsph.harvard.edu/health-systems-innovation-lab/hackathon/",
    "spec_url": "https://www.ucl.ac.uk/global-business-school-for-health/",
    "submission_platform": "Harvard HSIL Hub Application Portal",
    "estimated_hours": 24,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 5,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Individuals may apply solo and form interdisciplinary clinical + AI teams before the April 16–17 London Hub finals."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:45:00Z",
      "status": "open",
      "bot_gate_warning": "qualtrics_application_form",
      "agent_readability": "high_harvard_hub_page",
      "auth_required_for_info": false
    },
    "summary": "Global health-systems AI hackathon connecting clinicians, neuro/psychology researchers, and software engineers at the official London Hub.",
    "sha256_digest": "ed681c0e9b030993a1648f8b21c56fc249c43f781a175adc34612f4e9cb963a6"
  },
  {
    "id": "hacklondon-2027",
    "title": "HackLondon 2027 — UCL × King's College London",
    "organizer": "UCL Technology Society (TechSoc) × KCL Tech",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "Bloomsbury / Strand, London, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "web_standards",
      "fintech_quant",
      "open_source"
    ],
    "category": "hackathon",
    "start_date": "2027-02-27",
    "deadline_utc": "2027-02-18T23:59:00Z",
    "prize_usd": 12000,
    "prize_summary": "$12,000 Track Prizes & Hardware + London Tech Sponsor Perks",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free LLM API credits, cloud hosting vouchers, and 24h meals in Central London"
    ],
    "official_url": "https://hacklondon.org/",
    "spec_url": "https://ucltechsoc.com/",
    "submission_platform": "HackLondon Portal + Devpost",
    "estimated_hours": 24,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to enrolled university students from any UK or international university able to attend in Central London."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:45:00Z",
      "status": "watching_ticket_wave",
      "bot_gate_warning": "none_static_landing",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "London's classic inter-university 24-hour weekend buildathon co-hosted by UCL TechSoc and KCL Tech.",
    "sha256_digest": "3745c1e91f889680451d9b0a282840a99fc7b0c482fbb4a50174087a2b378d5d"
  },
  {
    "id": "encode-london-ai-agents-2027",
    "title": "Encode Hub London: Autonomous AI Agents Build Weekend",
    "organizer": "Encode Club",
    "scope": "uk_london",
    "modality": "hybrid",
    "location": "Shoreditch, London + Online Hybrid",
    "domain_tags": [
      "ai_agents",
      "mcp",
      "fintech_quant",
      "web_standards"
    ],
    "category": "hackathon",
    "start_date": "2027-01-22",
    "deadline_utc": "2027-01-24T17:00:00Z",
    "prize_usd": 18000,
    "prize_summary": "$18,000 Bounty Tracks + Encode Accelerator Fast-Track",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "$100+ LLM router & GPU inference credits for participating teams",
      "Free Shoreditch co-working & mentorship access"
    ],
    "official_url": "https://www.encode.club/ai",
    "spec_url": "https://lu.ma/encodeclub",
    "submission_platform": "Encode Portal + GitHub",
    "estimated_hours": 20,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Hybrid modality allows either Shoreditch in-person demoing or remote video submission."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:15:00Z",
      "status": "open",
      "bot_gate_warning": "luma_rsvp_for_venue_qr",
      "agent_readability": "high_luma_and_web",
      "auth_required_for_info": false
    },
    "summary": "3-day Shoreditch & online AI agent sprint focused on verifiable tool calls, agentic payments, and multi-model routing.",
    "sha256_digest": "6e796cb297369fd3a6bf04c2c13370660adea780595d063f00885be1338d6ccb"
  },
  {
    "id": "ucl-changemakers-video-2027",
    "title": "UCL ChangeMakers — Paid Student Digital Content Creator (Statistics Education)",
    "organizer": "UCL ChangeMakers (University College London)",
    "scope": "university_research",
    "modality": "hybrid",
    "location": "London / UCL Hybrid",
    "domain_tags": [
      "creative_video",
      "data_science",
      "education"
    ],
    "category": "research_grant",
    "start_date": "2027-01-15",
    "deadline_utc": "2027-01-04T17:00:00Z",
    "prize_usd": 950,
    "prize_summary": "~$950 (£750 Paid Stipend for 37.5 Hours · Solo Application)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Official UCL Arena Centre Student-Staff Partnership CV credential",
      "37.5 hours paid educational video production contract"
    ],
    "official_url": "https://www.ucl.ac.uk/teaching-learning/student-staff-partnerships/ucl-changemakers",
    "spec_url": "https://www.ucl.ac.uk/teaching-learning/student-staff-partnerships/ucl-changemakers",
    "submission_platform": "UCL Moodle / ChangeMakers Short Application",
    "estimated_hours": 6,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": "University College London",
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open exclusively to enrolled UCL students (solo application; online Microsoft Teams interview in mid-January)."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:20:00Z",
      "status": "open",
      "bot_gate_warning": "institutional_sso_required_for_full_brief",
      "agent_readability": "medium_public_overview_sso_detail",
      "auth_required_for_info": true
    },
    "summary": "Paid UCL student-staff partnership role producing concise, high-clarity educational videos making applied statistics intuitive for undergraduates.",
    "sha256_digest": "ba9b5e5d05751e6cf38e8a43f0248c262a513dd511197008f2f0a0cd4650c7b0"
  },
  {
    "id": "ucl-changemakers-ai-partnership-2027",
    "title": "UCL ChangeMakers — Student-Staff Partnership Project Grant (Effective AI Engagement)",
    "organizer": "UCL Arena Centre & ChangeMakers",
    "scope": "university_research",
    "modality": "hybrid",
    "location": "University College London, UK",
    "domain_tags": [
      "ai_agents",
      "education",
      "research_fellowship"
    ],
    "category": "research_grant",
    "start_date": "2027-02-08",
    "deadline_utc": "2027-01-25T13:00:00Z",
    "prize_usd": 1650,
    "prize_summary": "~$1,650 (£900/60h or £1,300/90h Funded Team Stipend)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Funded UCL curriculum & AI literacy research grant",
      "Presentation slot at UCL Education Conference"
    ],
    "official_url": "https://www.ucl.ac.uk/study/current-students/student-voice-and-partnerships/student-staff-partnerships/changemakers-projects/applying-changemakers-project",
    "spec_url": "https://www.ucl.ac.uk/teaching-learning/student-staff-partnerships/ucl-changemakers",
    "submission_platform": "UCL ChangeMakers Proposal Portal",
    "estimated_hours": 10,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": "University College London",
      "requires_in_person_city": null,
      "team_size_min": 2,
      "team_size_max": 5,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Requires at least 2 enrolled UCL students plus 1 UCL academic/professional staff co-sponsor."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:25:00Z",
      "status": "open",
      "bot_gate_warning": "institutional_sso_for_submission",
      "agent_readability": "high_public_guidelines",
      "auth_required_for_info": false
    },
    "summary": "Student-initiated funded UCL research grant co-designing responsible, high-agency AI workflows for university learning and assessment.",
    "sha256_digest": "792f0db4e06e6d848461c5069c4d25b9358da5104908a87cbed634cd9c65a9a8"
  },
  {
    "id": "ucl-ai-society-nexus-labs-2027",
    "title": "UCL AI Society Nexus Labs — Term 2 Healthcare & Human-Centred AI Research Cohort",
    "organizer": "UCL Artificial Intelligence Society",
    "scope": "uk_london",
    "modality": "hybrid",
    "location": "Bloomsbury, London + Online",
    "domain_tags": [
      "ai_agents",
      "health_bio",
      "bci_neurotech",
      "research_fellowship"
    ],
    "category": "workshop_research",
    "start_date": "2027-01-27",
    "deadline_utc": "2027-01-20T23:59:00Z",
    "prize_usd": 2000,
    "prize_summary": "$2,000 Shared GPU Compute Pool + Workshop Paper Submission Support",
    "free_credits_only": true,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free cloud GPU credits & LaTeX/arXiv preprint mentorship from PhD leads",
      "Co-authorship track targeting NeurIPS/ICML/MICCAI student workshops"
    ],
    "official_url": "https://linktr.ee/uclaisociety",
    "spec_url": "https://studentsunionucl.org/clubs-societies/artificial-intelligence-society",
    "submission_platform": "UCL AI Society Application Form",
    "estimated_hours": 40,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Primarily for UCL students (selected London intercollegiate collaborators considered)."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:50:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_links",
      "agent_readability": "medium_linktree_hub",
      "auth_required_for_info": false
    },
    "summary": "8-week collaborative undergraduate/MSc AI research incubator focused on healthcare AI, neural decoding, and human-centred LLM evaluation.",
    "sha256_digest": "555559a2a8b1b1ccaa55f665b61861e7ced3e9a26690000412ccacfe4f52a8e0"
  },
  {
    "id": "ucle-fomo-zero-to-demo-2027",
    "title": "UCLe × The FOMO Club: Zero-to-Demo 6-Hour AI MVP Sprint",
    "organizer": "UCL Entrepreneurs (UCLe) × The FOMO Club",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "BaseKX / Bloomsbury, London, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "entrepreneurship",
      "developer_tools"
    ],
    "category": "workshop_research",
    "start_date": "2027-01-23",
    "deadline_utc": "2027-01-21T23:59:00Z",
    "prize_usd": 2500,
    "prize_summary": "$2,500 Micro-Prizes & Cloud Credits (Strict Zero-Slide Live GitHub Demo Rule)",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free Vercel, Supabase, and LLM API credits for every builder",
      "Direct demo in front of London pre-seed angel operators"
    ],
    "official_url": "https://lu.ma/uclentrepreneurs",
    "spec_url": "https://lu.ma/uclentrepreneurs",
    "submission_platform": "Luma RSVP + Live Working URL + GitHub Commit Log",
    "estimated_hours": 6,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 3,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to London university builders and technical founders; pitch decks prohibited—live deployed software only."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:40:00Z",
      "status": "open",
      "bot_gate_warning": "luma_capacity_waitlist",
      "agent_readability": "high_luma_json_ld",
      "auth_required_for_info": false
    },
    "summary": "Fast-paced 6-hour London build workshop enforcing a strict no-slides rule: ship a working AI MVP and GitHub repo before demo hour.",
    "sha256_digest": "31b862e36565cf8405c9f3d7d394147586c881d384629706894e3315ddfe43f7"
  },
  {
    "id": "ucldata-quant-ai-challenge-2027",
    "title": "ucldata Term 2 Applied ML & Market Signal Datathon",
    "organizer": "UCL Data Science Society (ucldata)",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "UCL Bloomsbury Campus, London, UK",
    "domain_tags": [
      "fintech_quant",
      "machine_learning",
      "data_science"
    ],
    "category": "data_challenge",
    "start_date": "2027-02-06",
    "deadline_utc": "2027-02-04T18:00:00Z",
    "prize_usd": 3000,
    "prize_summary": "$3,000 Cash & Quant Firm Fast-Track Coffee Chats",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Cloud notebook compute credits & clean limit-order-book feature dataset"
    ],
    "official_url": "https://www.ucldata.co.uk/",
    "spec_url": "https://studentsunionucl.org/clubs-societies/data-science-society",
    "submission_platform": "ucldata Leaderboard + Jupyter Notebook",
    "estimated_hours": 14,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 3,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to UK university students (UCL society membership free/low-cost for UCL students)."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:40:00Z",
      "status": "open",
      "bot_gate_warning": "none_static_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Weekend hands-on feature engineering and time-series forecasting datathon hosted by UCL Data Science Society.",
    "sha256_digest": "246f095f8d0da9d35c9f2ee2e7295396db8235dec6a695e10c4980e47c340a31"
  },
  {
    "id": "ucl-medtech-neuro-hack-2027",
    "title": "UCL MedTech Clinical AI & Biosignal Buildathon 2027",
    "organizer": "UCL MedTech Society",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "Bloomsbury, London, United Kingdom",
    "domain_tags": [
      "bci_neurotech",
      "health_bio",
      "machine_learning"
    ],
    "category": "hackathon",
    "start_date": "2027-02-20",
    "deadline_utc": "2027-02-16T23:59:00Z",
    "prize_usd": 3500,
    "prize_summary": "$3,500 Prizes + Wearable/EEG Biosensor DevKits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "On-site EEG/PPG biosensor hardware loaners & pre-recorded clinical datasets",
      "Mentorship from UCL Hawkes Institute & NHS digital health clinicians"
    ],
    "official_url": "https://www.uclmedtech.com/",
    "spec_url": "https://studentsunionucl.org/clubs-societies/medtech-society",
    "submission_platform": "UCL MedTech Registration + Live Prototype",
    "estimated_hours": 16,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to London/UK university students across STEM, psychology, neuroscience, and medicine; hardware kits loaned on-site."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:30:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Hands-on London clinical AI and biosignal build event bridging neuroscience/psychology students with ML engineers.",
    "sha256_digest": "8858f40ef076366d201135ea088da35a6340f4cbcbeb9d64f71bab39231c5a71"
  },
  {
    "id": "cambridge-hackcambridge-2027",
    "title": "HackCambridge 2027",
    "organizer": "University of Cambridge Student Hackers",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "Cambridge, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "health_bio",
      "developer_tools",
      "fintech_quant"
    ],
    "category": "hackathon",
    "start_date": "2027-01-23",
    "deadline_utc": "2027-01-08T23:59:00Z",
    "prize_usd": 15000,
    "prize_summary": "$15,000 Track Prizes + Travel Reimbursements",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "UK rail travel reimbursement up to £50 + free API & cloud credits"
    ],
    "official_url": "https://hackcambridge.com/",
    "spec_url": "https://hackcambridge.com/",
    "submission_platform": "HackCambridge Portal + Devpost",
    "estimated_hours": 28,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "Cambridge, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Enrolled university students 18+ (50-min train from London King's Cross)."
    },
    "freshness": {
      "verified_at": "2026-12-13T19:50:00Z",
      "status": "open",
      "bot_gate_warning": "oauth_portal_for_application",
      "agent_readability": "high_static_landing",
      "auth_required_for_info": false
    },
    "summary": "Cambridge's premier 24-hour collegiate hackathon with strong deep-tech, AI safety, and quantitative research tracks.",
    "sha256_digest": "a200271f767086d1ac4017d80d8b5cdb2ca14e7f0f5df570422405f2a9cdd927"
  },
  {
    "id": "oxford-oxhack-2027",
    "title": "OxfordHack 2027",
    "organizer": "Oxford University Computer Society (CompSoc)",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "Oxford, United Kingdom",
    "domain_tags": [
      "ai_agents",
      "open_source",
      "fintech_quant",
      "web_standards"
    ],
    "category": "hackathon",
    "start_date": "2027-02-20",
    "deadline_utc": "2027-02-05T23:59:00Z",
    "prize_usd": 10000,
    "prize_summary": "$10,000 Prizes, Hardware & API Credits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free sponsor LLM/cloud credits & Oxford venue accommodation"
    ],
    "official_url": "https://oxfordhack.co.uk/",
    "spec_url": "https://oxcompsoc.net/",
    "submission_platform": "OxfordHack Portal + Devpost",
    "estimated_hours": 26,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": "Oxford, UK",
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to enrolled university students 18+ (~60-min train from London Paddington)."
    },
    "freshness": {
      "verified_at": "2026-12-13T19:45:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Annual University of Oxford 24-hour student hackathon featuring autonomous software, AI research, and civic tech challenges.",
    "sha256_digest": "d1856616f0f524b9a13f7185d4ed4a99f1e4c54b009870084af62857e0816b72"
  },
  {
    "id": "br41nio-bci-hackathon-2027",
    "title": "BR41N.IO Brain-Computer Interface Designers' Hackathon 2027 (Spring School)",
    "organizer": "g.tec Medical Engineering",
    "scope": "global_online",
    "modality": "hybrid",
    "location": "Global Online + European Hub Sites",
    "domain_tags": [
      "bci_neurotech",
      "machine_learning",
      "health_bio",
      "hardware_iot"
    ],
    "category": "hackathon",
    "start_date": "2027-04-12",
    "deadline_utc": "2027-04-10T09:00:00Z",
    "prize_usd": 6000,
    "prize_summary": "$6,000 (€5,500) Cash & Unicorn Hybrid Black EEG Hardware Awards",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free 10-day BCI & Neurotechnology Spring School lectures (140+ hours)",
      "Provided motor-imagery / P300 / SSVEP EEG datasets for remote software teams"
    ],
    "official_url": "https://www.br41n.io/",
    "spec_url": "https://www.gtec.at/spring-school/",
    "submission_platform": "BR41N.IO Submission Portal + GitHub",
    "estimated_hours": 24,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 2,
      "team_size_max": 6,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Data Analysis & Visualization track requires NO physical EEG headset (official g.tec datasets supplied); Hardware track uses Unicorn EEG."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:10:00Z",
      "status": "watching_2027_dates",
      "bot_gate_warning": "none_public_wordpress",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "24-hour international Brain-Computer Interface hackathon building real-time EEG decoders, neuro-rehabilitation tools, and brain-controlled interfaces.",
    "sha256_digest": "a41d4749b98fef11bd9614bfc17421f9057daaf0b8c4fe6cc782098664705c2b"
  },
  {
    "id": "neurotechx-student-comp-2027",
    "title": "NeuroTechX 2027 Annual Student Clubs Open BCI Competition",
    "organizer": "NeuroTechX Foundation",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "bci_neurotech",
      "open_source",
      "health_bio",
      "machine_learning"
    ],
    "category": "hackathon",
    "start_date": "2027-01-20",
    "deadline_utc": "2027-03-22T23:59:00Z",
    "prize_usd": 10000,
    "prize_summary": "$10,000 Cash & OpenBCI Cyton/Ganglion Neuro-Hardware Grants",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "OpenBCI & Muse SDK developer perks + cloud GPU decoding credits",
      "Global showcase to BCI industry employers (Synchron, Precision, Paradromics, g.tec)"
    ],
    "official_url": "https://neurotechx.com/",
    "spec_url": "https://neurotechx.com/studentclubs/",
    "submission_platform": "NeuroTechX Portal + YouTube Video + Open GitHub Repo",
    "estimated_hours": 35,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters"
      ],
      "student_only": true,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 8,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to undergraduate and master's student teams worldwide (Open Dataset / Software track needs no physical EEG rig)."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:05:00Z",
      "status": "open",
      "bot_gate_warning": "none_static_site",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Premier global student neurotechnology competition featuring open-dataset neural decoding and experimental BCI prototype tracks.",
    "sha256_digest": "5fc4d40c87ce06cfb8b7fa6eabf0980c326e21cf9d4cae760d12f6e8121cd16d"
  },
  {
    "id": "allen-institute-neural-data-2027",
    "title": "Allen Institute & DANDI Computational Neuroscience Open Data Challenge 2027",
    "organizer": "Allen Institute for Neural Dynamics",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "bci_neurotech",
      "machine_learning",
      "data_science",
      "research_fellowship"
    ],
    "category": "data_challenge",
    "start_date": "2027-01-15",
    "deadline_utc": "2027-03-10T23:59:00Z",
    "prize_usd": 8000,
    "prize_summary": "$8,000 Research Awards + Seattle Workshop Travel Fellowship",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free cloud JupyterHub access to NWB (Neurodata Without Borders) Neuropixels & calcium imaging archives"
    ],
    "official_url": "https://alleninstitute.org/",
    "spec_url": "https://dandiarchive.org/",
    "submission_platform": "GitHub + NWB Reproducible Notebook",
    "estimated_hours": 30,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open worldwide; ideal for computational neuroscience, psychology, and ML students working with NWB neural recordings."
    },
    "freshness": {
      "verified_at": "2026-12-13T19:20:00Z",
      "status": "open",
      "bot_gate_warning": "none_open_science_api",
      "agent_readability": "high_rest_api_and_docs",
      "auth_required_for_info": false
    },
    "summary": "Analyze open-access Neuropixels and behavioral recordings from the DANDI Archive to model decision-making and neural population dynamics.",
    "sha256_digest": "97e917da749bf88b76c26560e152ee22a67c5b009008f8daad7cfe2a91f2b7a4"
  },
  {
    "id": "google-summer-of-code-2027",
    "title": "Google Summer of Code (GSoC) 2027 — AI, Neuroinformatics & Open Web Orgs",
    "organizer": "Google Open Source (INCF, Mozilla, Python, Hugging Face, NumFOCUS)",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (Remote Paid Contributor)",
    "domain_tags": [
      "open_source",
      "ai_agents",
      "bci_neurotech",
      "web_standards"
    ],
    "category": "grant_fellowship",
    "start_date": "2027-03-16",
    "deadline_utc": "2027-03-31T18:00:00Z",
    "prize_usd": 6000,
    "prize_summary": "$3,000–$6,600 Paid Contributor Stipend (Purchasing-Power Adjusted)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "12-week 1:1 open-source maintainer mentorship (e.g., INCF/MNE-Python, Mozilla, LangChain)",
      "Official Google Open Source completion certificate & referral network"
    ],
    "official_url": "https://summerofcode.withgoogle.com/",
    "spec_url": "https://summerofcode.withgoogle.com/rules",
    "submission_platform": "GSoC Contributor Portal (Technical Proposal + Prior PRs)",
    "estimated_hours": 25,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Solo individual application; open to students 18+ and beginner-to-intermediate open-source contributors globally."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:10:00Z",
      "status": "open",
      "bot_gate_warning": "google_oauth_for_proposal_upload",
      "agent_readability": "high_public_org_catalog",
      "auth_required_for_info": false
    },
    "summary": "Paid summer open-source engineering fellowship including MNE-Python/INCF neuroinformatics, Mozilla tools, and agentic web ecosystems.",
    "sha256_digest": "7be4875fae0ac238c4a3f22d9b0c27f4fae018198a696f23ec539a1e4734af6c"
  },
  {
    "id": "linux-foundation-lfx-spring-2027",
    "title": "Linux Foundation LFX Mentorship — Spring 2027 (AI & Cloud Native)",
    "organizer": "The Linux Foundation / LF AI & Data",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "open_source",
      "ai_agents",
      "cloud",
      "mcp"
    ],
    "category": "grant_fellowship",
    "start_date": "2027-01-15",
    "deadline_utc": "2027-02-09T23:59:00Z",
    "prize_usd": 5000,
    "prize_summary": "$3,000–$6,000 Paid Mentee Stipend (12-Week Remote Term)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Paid open-source mentorship on LF AI & Data, PyTorch, OpenTelemetry, and CNCF projects",
      "Complimentary KubeCon / Open Source Summit registration"
    ],
    "official_url": "https://mentorship.lfx.linuxfoundation.org/",
    "spec_url": "https://docs.linuxfoundation.org/lfx/mentorship",
    "submission_platform": "LFX Mentorship Portal",
    "estimated_hours": 15,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Individual mentorship (18+); applicants cannot hold a full-time software job simultaneously during full-time LFX cohorts."
    },
    "freshness": {
      "verified_at": "2026-12-13T19:15:00Z",
      "status": "open",
      "bot_gate_warning": "lfx_spa_requires_api_or_js",
      "agent_readability": "medium_json_api_backed",
      "auth_required_for_info": false
    },
    "summary": "Paid 12-week remote open-source engineering mentorship across Linux Foundation AI, observability, and agent infrastructure projects.",
    "sha256_digest": "463c865064ce5866853757bda012cedb50da3e0e6811fa2f7a05d35e068dfebe"
  },
  {
    "id": "outreachy-may-2027",
    "title": "Outreachy Open Source & Open Science Paid Remote Internships (May 2027 Cohort)",
    "organizer": "Outreachy / Software Freedom Conservancy",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "open_source",
      "data_science",
      "web_standards"
    ],
    "category": "grant_fellowship",
    "start_date": "2027-01-18",
    "deadline_utc": "2027-02-05T16:00:00Z",
    "prize_usd": 7000,
    "prize_summary": "$7,000 Total Remote Internship Stipend (May–August 2027)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "3-month paid remote mentorship with Mozilla, Wikimedia, GNOME, and Open Science orgs"
    ],
    "official_url": "https://www.outreachy.org/",
    "spec_url": "https://www.outreachy.org/apply/eligibility/",
    "submission_platform": "Outreachy Application Portal",
    "estimated_hours": 12,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Subject to Outreachy systemic-bias/underrepresentation eligibility essay and 7+ weeks of full-time summer availability (Northern Hemisphere students eligible)."
    },
    "freshness": {
      "verified_at": "2026-12-13T18:30:00Z",
      "status": "open",
      "bot_gate_warning": "none_clean_django_html",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Paid $7,000 remote open-source internships spanning Mozilla, open science, data tooling, and web standards.",
    "sha256_digest": "e8c055c17df80c47f178c503b2f4a02c040077e6a13d5e461b45d8a4dfd200d2"
  },
  {
    "id": "ukri-turing-ug-placement-2027",
    "title": "Alan Turing Institute / UKRI AI Summer Undergraduate Research Placement 2027",
    "organizer": "The Alan Turing Institute & UK AI Ecosystem",
    "scope": "uk_london",
    "modality": "hybrid",
    "location": "British Library / London & UK Partner Universities",
    "domain_tags": [
      "machine_learning",
      "ai_agents",
      "health_bio",
      "research_fellowship"
    ],
    "category": "research_grant",
    "start_date": "2027-06-15",
    "deadline_utc": "2027-01-29T16:00:00Z",
    "prize_usd": 4800,
    "prize_summary": "~$4,800 (£3,800 Paid 8-Week London Living Wage Research Stipend)",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Access to national AI research compute clusters",
      "8-week supervised research placement in London / UK"
    ],
    "official_url": "https://www.turing.ac.uk/work-turing/studentships-and-placements",
    "spec_url": "https://www.turing.ac.uk/",
    "submission_platform": "Turing Careers & Academic Placement Portal",
    "estimated_hours": 10,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB"
      ],
      "uk_university_only": true,
      "specific_institution": null,
      "requires_in_person_city": "London, UK",
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open to penultimate/middle-year undergraduates enrolled at a UK university with UK right-to-work (including eligible Student Visa vacation work rules)."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:20:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_page",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Paid 8-week summer undergraduate research placement applying machine learning to health, defence/security, and public-interest science.",
    "sha256_digest": "9590d12ed5f005480c1e28c229ac0a4e2860dbece11c8685f11491d2a352603e"
  },
  {
    "id": "wellcome-biomedical-vacation-2027",
    "title": "Wellcome Biomedical & Cognitive Neuroscience Vacation Scholarship 2027",
    "organizer": "Wellcome Trust",
    "scope": "uk_london",
    "modality": "in_person",
    "location": "UK & Republic of Ireland Host University Labs (incl. UCL)",
    "domain_tags": [
      "bci_neurotech",
      "health_bio",
      "research_fellowship"
    ],
    "category": "research_grant",
    "start_date": "2027-06-21",
    "deadline_utc": "2027-02-18T17:00:00Z",
    "prize_usd": 4200,
    "prize_summary": "~$4,200 (6–8 Weeks Paid Real Living Wage Stipend + Lab Consumables)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Up to £500 travel/accommodation supplement + lab research consumables grant"
    ],
    "official_url": "https://wellcome.org/grant-funding/schemes/biomedical-vacation-scholarships",
    "spec_url": "https://wellcome.org/grant-funding/schemes/biomedical-vacation-scholarships",
    "submission_platform": "Host University / Wellcome Scheme Coordinator",
    "estimated_hours": 12,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad"
      ],
      "student_only": true,
      "countries_allowed": [
        "GB",
        "IE"
      ],
      "uk_university_only": true,
      "specific_institution": null,
      "requires_in_person_city": "London / UK Host Lab",
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Strictly middle-year undergraduates enrolled in science, psychology, neuroscience, biomedical, or quantitative degrees in the UK or Ireland."
    },
    "freshness": {
      "verified_at": "2026-12-13T20:25:00Z",
      "status": "open",
      "bot_gate_warning": "none_clean_static_html",
      "agent_readability": "high_clean_html",
      "auth_required_for_info": false
    },
    "summary": "Paid 6-to-8-week summer wet-lab or computational neuroscience/psychology research scholarship at leading UK universities.",
    "sha256_digest": "8b43433a8297c6fa7daccf36e85efa16907c55f04568dd99ed1f20bba225b5be"
  },
  {
    "id": "mit-nanda-agent-fellows-2027",
    "title": "NANDA Decentralized Agentic Web Research & Registry Microgrants",
    "organizer": "Project NANDA (MIT Media Lab Decentralized AI Ecosystem)",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online",
    "domain_tags": [
      "ai_agents",
      "web_standards",
      "mcp",
      "privacy_security",
      "research_fellowship"
    ],
    "category": "grant_fellowship",
    "start_date": "2027-01-12",
    "deadline_utc": "2027-02-25T23:59:00Z",
    "prize_usd": 5000,
    "prize_summary": "$2,500–$5,000 Open Protocol Microgrants + NANDA Index Verification Credits",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Sponsored LLM inference & cloud hosting credits for public AgentFacts nodes",
      "Co-publication & standards working-group participation"
    ],
    "official_url": "https://nandaindex.org/",
    "spec_url": "https://worldwideagenticweb.org/",
    "submission_platform": "NANDA Registry + GitHub",
    "estimated_hours": 18,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 3,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Open globally to student researchers and open-source engineers contributing interoperable agent discovery, trust, or registry tools."
    },
    "freshness": {
      "verified_at": "2026-12-13T23:05:00Z",
      "status": "open",
      "bot_gate_warning": "none_open_registry",
      "agent_readability": "high_agent_native",
      "auth_required_for_info": false
    },
    "summary": "Microgrants supporting open protocols for agent discovery, cryptographic AgentFacts verification, and decentralized agent-to-agent coordination.",
    "sha256_digest": "eadbad39bc0a8249ed1fe60883b7a04e3fc7786f45c6ccfdae98348f184812af"
  },
  {
    "id": "mlh-fellowship-summer-2027",
    "title": "MLH Fellowship — Open Source & AI Engineering Track (Summer 2027)",
    "organizer": "Major League Hacking (MLH)",
    "scope": "global_online",
    "modality": "online",
    "location": "Global Online (12-Week Remote Pod)",
    "domain_tags": [
      "open_source",
      "ai_agents",
      "developer_tools"
    ],
    "category": "grant_fellowship",
    "start_date": "2027-06-01",
    "deadline_utc": "2027-03-08T23:59:00Z",
    "prize_usd": 5000,
    "prize_summary": "Up to $5,000 Educational Stipend + Corporate Maintainer Mentorship",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Cloud & AI developer credits + daily standups with senior OSS engineers"
    ],
    "official_url": "https://fellowship.mlh.io/",
    "spec_url": "https://fellowship.mlh.io/programs/open-source",
    "submission_platform": "MLH Fellowship Portal (Code Sample + Technical Interview)",
    "estimated_hours": 10,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "bootcamp",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 1,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Solo individual application; requires non-trivial original GitHub code sample."
    },
    "freshness": {
      "verified_at": "2026-12-13T18:50:00Z",
      "status": "open",
      "bot_gate_warning": "mlh_oauth_login",
      "agent_readability": "high_public_docs",
      "auth_required_for_info": false
    },
    "summary": "12-week remote software engineering alternative to traditional internships contributing production PRs to major open-source AI repositories.",
    "sha256_digest": "456259986dbc2be2b492878a07d4aab0a60e2763d61bd9db60dd949abc8bc203"
  },
  {
    "id": "lg-aimers-10-2027",
    "title": "LG Aimers Cohort 10 — Online AI Curriculum & Industrial Datathon",
    "organizer": "LG AI Research",
    "scope": "apac_kr_online",
    "modality": "online",
    "location": "Online (Phase 1–2 Remote; Championship Final Hybrid)",
    "domain_tags": [
      "machine_learning",
      "data_science",
      "enterprise"
    ],
    "category": "data_challenge",
    "start_date": "2027-01-05",
    "deadline_utc": "2027-01-26T14:59:00Z",
    "prize_usd": 15000,
    "prize_summary": "$15,000+ Total Awards + LG Affiliate Hiring Credit & Official Certificate",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Free graduate-level AI lecture curriculum by LG AI Research & university professors",
      "Dacon GPU datathon environment access"
    ],
    "official_url": "https://www.lgaimers.ai/",
    "spec_url": "https://www.lgaimers.ai/",
    "submission_platform": "LG Aimers / Dacon Online Platform",
    "estimated_hours": 30,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "KR",
        "GB",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 19,
      "notes": "Open to youth ages 19–29 (Korean language curriculum & Dacon online leaderboard; overseas Korean university students can complete Phases 1 & 2 remotely)."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:05:00Z",
      "status": "watching_cohort_open",
      "bot_gate_warning": "none_public_portal",
      "agent_readability": "medium_korean_portal",
      "auth_required_for_info": false
    },
    "summary": "Flagship industrial AI training and tabular/vision/LLM datathon run by LG AI Research for young engineers ages 19–29.",
    "sha256_digest": "17d973928f96d1767ecb4375ad93e4ddca4450e91af77c49bfb47210adb4255f"
  },
  {
    "id": "sejong-ai-spark-2026",
    "title": "Sejong Cyber University National AI Contest ('AI Spark')",
    "organizer": "Sejong Cyber University",
    "scope": "apac_kr_online",
    "modality": "online",
    "location": "Online Submission",
    "domain_tags": [
      "creative_video",
      "ai_agents",
      "education"
    ],
    "category": "creative_ai",
    "start_date": "2026-11-15",
    "deadline_utc": "2026-12-20T14:59:00Z",
    "prize_usd": 11000,
    "prize_summary": "~$11,000 (₩15,000,000 Total Cash Pool)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Open to any generative AI workflow or applied AI learning demo (<=3 min MP4)"
    ],
    "official_url": "https://www.wevity.com/?c=find&s=1&gbn=view&ix=112285",
    "spec_url": "https://home.sjcu.ac.kr/",
    "submission_platform": "Online Portal (<=3 min MP4 / Workflow Showcase)",
    "estimated_hours": 10,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "high_school",
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "KR",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 16,
      "notes": "100% online submission; Korean-language title/caption metadata expected."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:50:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_listing",
      "agent_readability": "high_static_html",
      "auth_required_for_info": false
    },
    "summary": "Online generative AI workflow and short-form video showcase rewarding practical everyday and academic AI productivity systems.",
    "sha256_digest": "40e9c17e025ae2531fd605db7a4088c9aeb7be03bed5dde5ef9a5669b6d718e3"
  },
  {
    "id": "kvic-startup-wings-ai-2026",
    "title": "KVIC 'Wings for Startups' Generative AI Short-Form Video Challenge",
    "organizer": "Korea Venture Investment Corp (KVIC)",
    "scope": "apac_kr_online",
    "modality": "online",
    "location": "Online Submission",
    "domain_tags": [
      "creative_video",
      "entrepreneurship"
    ],
    "category": "creative_ai",
    "start_date": "2026-11-25",
    "deadline_utc": "2026-12-29T14:59:00Z",
    "prize_usd": 7500,
    "prize_summary": "~$7,500 Cash Prizes across Grand, Excellence & Popularity Tiers",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Official KVIC public media feature for winning AI creators"
    ],
    "official_url": "https://www.wevity.com/?c=find&s=1&gbn=view&ix=112682",
    "spec_url": "https://www.kvic.or.kr/",
    "submission_platform": "Online Form (~60s 9:16 Vertical AI Short-Form)",
    "estimated_hours": 8,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "high_school",
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "KR",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 3,
      "requires_hardware": [],
      "age_min": 16,
      "notes": "100% online submission; 9:16 vertical short-form generative AI video."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:50:00Z",
      "status": "open",
      "bot_gate_warning": "google_forms_sign_in_for_upload",
      "agent_readability": "high_static_html",
      "auth_required_for_info": false
    },
    "summary": "60-second vertical 9:16 AI short-form storytelling contest highlighting venture innovation and startup ecosystems.",
    "sha256_digest": "8d70c794684f6eca109aa995fdc5cecd05597157eb4bda39133df710ad241860"
  },
  {
    "id": "newtake-ai-film-2027",
    "title": "NEW TAKE ON AI 2027 — Generative AI Short-Form & Film Contest",
    "organizer": "NewTake Creative AI",
    "scope": "apac_kr_online",
    "modality": "online",
    "location": "Online Submission",
    "domain_tags": [
      "creative_video",
      "multimodal"
    ],
    "category": "creative_ai",
    "start_date": "2026-11-20",
    "deadline_utc": "2027-01-05T14:59:00Z",
    "prize_usd": 36000,
    "prize_summary": "~$36,000 (₩50.24M Cash & Production Grants)",
    "free_credits_only": false,
    "has_free_credits": false,
    "perks_and_credits": [
      "Any AI video/audio pipeline permitted (9:16 short-form and 16:9 cinema tracks)"
    ],
    "official_url": "https://www.wevity.com/?c=find&s=1&gbn=view&ix=112589",
    "spec_url": "https://www.wevity.com/?c=find&s=1&gbn=view&ix=112589",
    "submission_platform": "Online Portal",
    "estimated_hours": 12,
    "effort_tier": "low",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "KR",
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "Tool-agnostic generative AI video contest with a dedicated 9:16 vertical shorts category."
    },
    "freshness": {
      "verified_at": "2026-12-13T22:50:00Z",
      "status": "open",
      "bot_gate_warning": "none_public_listing",
      "agent_readability": "high_static_html",
      "auth_required_for_info": false
    },
    "summary": "High-prize online generative AI film and 9:16 vertical short-form competition accepting tool-agnostic 3D/AI visual storytelling.",
    "sha256_digest": "67c117afbebee2af006cb8e5efa43d7a1e48bc069f5f0ac2478d39981bb73eb5"
  },
  {
    "id": "daker-open-agent-sprint-2027",
    "title": "DAKER 2027 Autonomous Data & LLM Agent Benchmark Sprint",
    "organizer": "Dacon / DAKER AI",
    "scope": "apac_kr_online",
    "modality": "online",
    "location": "Global / APAC Online",
    "domain_tags": [
      "ai_agents",
      "machine_learning",
      "data_science"
    ],
    "category": "data_challenge",
    "start_date": "2027-01-20",
    "deadline_utc": "2027-02-12T09:00:00Z",
    "prize_usd": 9000,
    "prize_summary": "$9,000 Cash Pool + Cloud GPU Compute Vouchers",
    "free_credits_only": false,
    "has_free_credits": true,
    "perks_and_credits": [
      "Cloud GPU evaluation credits for top 30 Phase 1 teams"
    ],
    "official_url": "https://daker.ai/",
    "spec_url": "https://dacon.io/",
    "submission_platform": "DAKER / Dacon Online Leaderboard",
    "estimated_hours": 22,
    "effort_tier": "medium",
    "eligibility": {
      "degree_levels": [
        "undergrad",
        "masters",
        "phd",
        "open"
      ],
      "student_only": false,
      "countries_allowed": [
        "GLOBAL"
      ],
      "uk_university_only": false,
      "specific_institution": null,
      "requires_in_person_city": null,
      "team_size_min": 1,
      "team_size_max": 4,
      "requires_hardware": [],
      "age_min": 18,
      "notes": "100% online leaderboard and reproducible code verification."
    },
    "freshness": {
      "verified_at": "2026-12-13T21:20:00Z",
      "status": "open",
      "bot_gate_warning": "spa_portal_login_for_download",
      "agent_readability": "medium_spa_json",
      "auth_required_for_info": false
    },
    "summary": "Online benchmark challenge evaluating RAG accuracy, tool-use reliability, and structured reasoning in autonomous data agents.",
    "sha256_digest": "e4802d266292fac5fa1b40a963083eb72485d6cf9b0465f129adcc4bbe797b47"
  }
];
