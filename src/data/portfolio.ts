import { AURORA_PRESETS } from '../components/thumbnails/aurora-palette';
import type { Thumbnail } from '../components/thumbnails/types';
import { BIRTHDAY } from '../config/profile';
import type { Lang } from '../i18n/translations';
import { calcAge } from '../lib/date/calcAge';

export type Localized = Record<Lang, string>;

export interface SocialLink {
  id: 'github' | 'zenn';
  label: string;
  handle: string;
  url: string;
}

export interface ArticleItem {
  title: Localized;
  publishedAt: string;
  summary: Localized;
  url: string;
  tags: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  year: string;
  status?: 'in-progress';
  note?: Localized;
  summary: Localized;
  tags: string[];
  github: string;
  thumbnail: Thumbnail;
}

export interface WorkProject {
  period: Localized;
  title: Localized;
  summary: Localized;
  tags: string[];
}

export interface BackgroundItem {
  period: Localized;
  title: Localized;
  description?: Localized;
}

export const PROFILE = {
  name: {
    ja: '石黒 康太',
    en: 'Kota Ishikuro',
  } as Localized,
  subName: {
    ja: 'Kota Ishikuro',
    en: '石黒 康太',
  } as Localized,
  role: {
    ja: 'バックエンド / インフラ・AI エンジニア',
    en: 'Backend / Infrastructure & AI Engineer',
  } as Localized,
  age: calcAge(BIRTHDAY),
  coordinates: '36.6513° N  138.1810° E',
  location: {
    ja: '長野県（信州大学）',
    en: 'Nagano, Japan (Shinshu Univ.)',
  } as Localized,
  origin: {
    ja: '富山県富山市',
    en: 'Toyama, Japan',
  } as Localized,
  hobby: {
    ja: '登山・山歩き / サッカー',
    en: 'Mountaineering / Soccer',
  } as Localized,
  tagline: {
    ja: '長野でバックエンド・インフラ・AIを開発している学生エンジニアです。',
    en: 'Student software engineer in Nagano working on backend, infrastructure, and AI.',
  } as Localized,
  aboutLead: {
    ja: 'わからない仕組みを、自分で動かして確かめることが好きです。',
    en: 'I like figuring out how things work by building and testing them myself.',
  } as Localized,
  aboutBody: {
    ja: '信州大学で情報工学を学びながら、大学1年の春からスタートアップでプロダクト開発に携わっています。データ基盤やSaaSのバックエンド、AIエージェント基盤、Cloud RunとTerraformを使ったデプロイ自動化など、システムの裏側を中心に手を動かしてきました。気になった技術は自分で再現して検証する性分です。休日は長野や富山の山を歩くことが多いです。',
    en: 'While studying computer engineering at Shinshu University, I have been building products at a startup since the spring of my freshman year. Most of my work focuses on what runs behind the scenes—data pipelines, SaaS backends, AI agent platforms, and deployment automation with Cloud Run and Terraform. Whenever a technology catches my interest, I tend to reproduce it myself and verify how it behaves. On weekends, I often spend time hiking the mountains of Nagano and Toyama.',
  } as Localized,
} as const;

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'github',
    label: 'GitHub',
    handle: 'gesop0n',
    url: 'https://github.com/gesop0n',
  },
  {
    id: 'zenn',
    label: 'Zenn',
    handle: '@kota35',
    url: 'https://zenn.dev/kota35',
  },
];

export const ZENN_ARTICLES: ArticleItem[] = [
  {
    title: {
      ja: 'Cookie のセキュリティ属性を雰囲気で設定しないための、Chrome 挙動とセッション防御の整理',
      en: 'Understanding Cookie Security Attributes Beyond Guesswork: Chrome Behavior & Session Defense',
    },
    publishedAt: '2026.12.29',
    summary: {
      ja: 'Hono の検証アプリを Google Chrome（Playwright + CDP）で動かし、Secure・Domain / __Host-・SameSite=Lax・HttpOnly の防げる範囲と突破される条件を整理しました。',
      en: 'Ran a Hono verification app against Google Chrome (Playwright + CDP) to map out what Secure, Domain / __Host-, SameSite=Lax, and HttpOnly actually protect against—and where they break down.',
    },
    url: 'https://zenn.dev/kota35/articles/658324e0a8655b',
    tags: ['Cookie', 'Security', 'Chrome', 'Hono', 'Playwright'],
  },
  {
    title: {
      ja: '「HTTPSなら安全」を壊して確かめる：MITMとHSTSの実験',
      en: 'Breaking "HTTPS is Safe": Hands-on MITM & HSTS Experiments',
    },
    publishedAt: '2026.12.28',
    summary: {
      ja: 'Kotlin + Ktor で正規サーバーと攻撃者プロキシ（MITM）を自作し、盗聴・証明書検証回避・HTTP→HTTPSリダイレクトの限界をパケットと自動テストで検証しました。',
      en: 'Built a legitimate server and a MITM proxy in Kotlin + Ktor to verify eavesdropping, certificate bypass, and HTTP-to-HTTPS redirect pitfalls with packet captures and automated tests.',
    },
    url: 'https://zenn.dev/kota35/articles/18dbbca0ab1731',
    tags: ['HTTPS', 'HSTS', 'MITM', 'Kotlin', 'Ktor'],
  },
  {
    title: {
      ja: '認可モデルを決める前に、要求を書き出してみる ― ドキュメント共有SaaSで考えるACL・RBAC・ABAC・ReBAC',
      en: 'Writing Down Requirements Before Choosing an AuthZ Model: ACL, RBAC, ABAC, and ReBAC',
    },
    publishedAt: '2026.08.05',
    summary: {
      ja: 'ドキュメント共有SaaSを題材に、ACL・RBAC・ABAC・ReBACの設計トレードオフを実務の要求ベースで整理した記事です。',
      en: 'An engineering breakdown comparing ACL, RBAC, ABAC, and ReBAC trade-offs grounded in real-world requirements for a document-sharing SaaS.',
    },
    url: 'https://zenn.dev/kota35/articles/97b8ee76e281dc',
    tags: ['Authorization', 'RBAC', 'ReBAC', 'Architecture'],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'kazokuai',
    title: 'kazokuai',
    year: '2026',
    summary: {
      ja: '離れて暮らす高齢者の固定電話にAIが電話をかけ、話した様子を家族のアプリへ届ける見守りサービス。',
      en: 'Elder-care service where AI places natural phone calls to landlines and shares daily conversation updates with family members via an app.',
    },
    tags: ['Dart', 'Go', 'Python'],
    github: 'https://github.com/gesop0n/kazokuai',
    thumbnail: { kind: 'aurora', palette: AURORA_PRESETS.warm },
  },
  {
    id: 'gledit',
    title: 'gledit',
    year: '2026',
    summary: {
      ja: 'Rust + GPUI で自作している自分用の軽量GUIエディタ。余計な機能を省き、マウス操作を交えない完全なVim操作を目指して開発しています。',
      en: 'Lightweight personal GUI code editor built from scratch in Rust and GPUI—stripping away extras in pursuit of a pure, keyboard-only Vim workflow.',
    },
    tags: ['Rust', 'GPUI', 'Nix'],
    github: 'https://github.com/gesop0n/gledit',
    thumbnail: { kind: 'aurora', palette: AURORA_PRESETS.amber },
  },
  {
    id: 'http-https-security-demo',
    title: 'http-https-security-demo',
    year: '2026',
    summary: {
      ja: 'HTTP と HTTPS の安全性の違い（受動的盗聴・証明書検証回避・HSTS）を Kotlin + Ktor と自動テストで再現・検証するデモ。',
      en: 'Hands-on Kotlin + Ktor demo verifying HTTP vs. HTTPS security—passive eavesdropping, MITM certificate bypass, redirects, and HSTS.',
    },
    tags: ['Kotlin', 'Ktor', 'HTTPS', 'HSTS'],
    github: 'https://github.com/gesop0n/http-https-security-demo',
    thumbnail: {
      kind: 'mesh',
      base: '#180828',
      blobs: [
        { color: '#f43f5e', x: 18, y: 24 },
        { color: '#8b5cf6', x: 82, y: 24 },
        { color: '#6366f1', x: 52, y: 84 },
        { color: '#ec4899', x: 22, y: 78 },
      ],
    },
  },
  {
    id: 'go-ratelimit',
    title: 'go-ratelimit',
    year: '2025',
    summary: {
      ja: 'Go + Redis で実装したレートリミッター。負荷制御アルゴリズムと分散状態管理の挙動を実験・検証しています。',
      en: 'Distributed rate limiter implemented in Go and Redis to experiment with traffic shaping and shared state consistency.',
    },
    tags: ['Go', 'Docker', 'Redis'],
    github: 'https://github.com/gesop0n/go-ratelimit',
    thumbnail: {
      kind: 'mesh',
      base: '#0b2226',
      blobs: [
        { color: '#38bdf8', x: 20, y: 20 },
        { color: '#34d399', x: 80, y: 30 },
        { color: '#0ea5e9', x: 50, y: 80 },
        { color: '#2dd4bf', x: 85, y: 80 },
      ],
    },
  },
  {
    id: 'portfolio',
    title: 'portfolio',
    year: '2025 – 2026',
    summary: {
      ja: 'Astro + Tailwind CSS + Three.js で構築している個人ポートフォリオ。国土地理院の北アルプス実測標高データを用いた3D登攀シーンを備えています。',
      en: 'Personal portfolio built with Astro, Tailwind CSS, and Three.js, featuring a 3D Northern Alps ascent rendered from real GSI elevation data.',
    },
    tags: ['Astro', 'Tailwind CSS', 'Three.js', 'TypeScript'],
    github: 'https://github.com/gesop0n/portfolio',
    thumbnail: {
      kind: 'mesh',
      base: '#1e1b4b',
      blobs: [
        { color: '#818cf8', x: 15, y: 20 },
        { color: '#c084fc', x: 80, y: 25 },
        { color: '#60a5fa', x: 55, y: 85 },
        { color: '#a78bfa', x: 20, y: 75 },
      ],
    },
  },
  {
    id: 'repat',
    title: 'repat',
    year: '2026',
    summary: {
      ja: 'Go・TypeScript・React・OpenAPI・PostgreSQL で開発しているプロダクト。フロントの空気感と堅牢なAPI設計の両立を探求しています。',
      en: 'Full-stack product in active development with Go, TypeScript, React, OpenAPI, and PostgreSQL—combining atmospheric UI with reliable API design.',
    },
    tags: ['Go', 'TypeScript', 'React', 'OpenAPI', 'PostgreSQL'],
    github: 'https://github.com/gesop0n/repat',
    thumbnail: { kind: 'aurora' },
  },
];

export const BACKGROUND_ITEMS: BackgroundItem[] = [
  {
    period: { ja: '2023年4月 – 現在', en: 'Apr 2023 – Present' },
    title: {
      ja: '信州大学 工学部 電子情報システム工学科',
      en: 'Shinshu University, Dept. of Electrical & Computer Engineering',
    },
    description: {
      ja: '情報プログラム所属。アルゴリズム・データ構造、OS、コンピュータネットワーク、データベース、機械学習を履修。',
      en: 'Information Program. Studying CS fundamentals including algorithms & data structures, OS, networking, databases, and machine learning.',
    },
  },
  {
    period: { ja: '2004年6月2日', en: 'Jun 2, 2004' },
    title: {
      ja: '富山県富山市 生まれ',
      en: 'Born in Toyama City, Toyama',
    },
  },
];

export const WORK_PROJECTS: WorkProject[] = [
  {
    period: { ja: '2025年9月 – 現在', en: 'Sep 2025 – Present' },
    title: {
      ja: 'マーケティング支援SaaS開発',
      en: 'Marketing SaaS Development',
    },
    summary: {
      ja: 'AIで広告クリエイティブ作成・データ分析を支援するSaaS開発に参加。n8n内のChromiumをBrowserlessとしてCloud Runへ分離しメモリ不足による停止を解消。MastraからAI SDKへの移行PoC、BigQueryパイプライン、FigmaプラグインPoCを担当。',
      en: 'Building an AI-powered ad creative and analytics SaaS. Extracted Chromium from n8n into a standalone Browserless service on Cloud Run to eliminate OOM crashes, built a Mastra-to-AI SDK migration PoC, implemented BigQuery pipelines, and prototyped a Figma HTML import plugin.',
    },
    tags: [
      'TypeScript',
      'Next.js',
      'React',
      'Tailwind CSS',
      'Hono.js',
      'tRPC',
      'Prisma',
      'NeonDB',
      'Vercel',
      'Cloud Run',
    ],
  },
  {
    period: { ja: '2025年4月 – 2025年6月', en: 'Apr – Jun 2025' },
    title: {
      ja: 'AIエージェントバックエンドを0から設計・開発',
      en: 'AI Agent Backend — Designed & Built from Scratch',
    },
    summary: {
      ja: '人材プラットフォーム向けAIチャット機能のBEを0から構築。Dify / LangGraphの複数エージェントを単一エンドポイントで管理する設計を立案し、技術選定・CI/CD構築・Firestore導入まで担当。',
      en: 'Architected and built a backend from scratch for an HR platform AI chat feature. Designed a single-endpoint gateway managing Dify and LangGraph agents, owning tech selection, CI/CD, and Firestore integration.',
    },
    tags: ['Python', 'FastAPI', 'Firestore', 'Cloud Run', 'Docker'],
  },
  {
    period: { ja: '2025年1月 – 2025年2月', en: 'Jan – Feb 2025' },
    title: {
      ja: 'Slack AIアシスタント開発（0から構築）',
      en: 'Slack AI Assistant (Built from Scratch)',
    },
    summary: {
      ja: 'Slackの議論に参加するAIボットを0から構築。インサイドセールスのスレッドで100件超の会話履歴を踏まえた応答を実現し、社外チャンネルの未返信リマインド機能も実装。',
      en: 'Built a Slack AI bot from scratch used in inside sales threads to reply with 100+ message context, along with unreplied message reminders for external channels.',
    },
    tags: ['Python', 'FastAPI', 'LangGraph', 'Slack API', 'Cloud Run', 'Cloud Tasks'],
  },
  {
    period: { ja: '2024年9月 – 2025年2月', en: 'Sep 2024 – Feb 2025' },
    title: {
      ja: '分析ダッシュボードSaaS開発・デプロイ自動化',
      en: 'Analytics Dashboard SaaS & Deploy Automation',
    },
    summary: {
      ja: '自社データ可視化WebアプリのSQLクエリ開発に加え、TerraformベースのCloud RunデプロイをShellスクリプトで自動化し、手作業3〜5分を1コマンド・1分以内に短縮。',
      en: 'Developed analytics SQL queries for an in-house data visualization SaaS and automated Terraform-based Cloud Run deployments via shell scripting, cutting manual 3–5 min releases to under 1 minute.',
    },
    tags: [
      'TypeScript',
      'Hono.js',
      'Next.js',
      'GraphQL',
      'Terraform',
      'Cloud Run',
      'BigQuery',
      'Prisma',
    ],
  },
  {
    period: { ja: '2024年3月 – 2024年8月', en: 'Mar – Aug 2024' },
    title: {
      ja: '広告データ分析ダッシュボード構築',
      en: 'Advertising Analytics Dashboard',
    },
    summary: {
      ja: 'troccoでデータパイプラインを構築してBigQueryへ転送・加工し、Looker Studioで広告データのBIダッシュボードを構築。',
      en: 'Constructed advertising data pipelines with trocco into BigQuery for transformation and delivered Looker Studio BI dashboards.',
    },
    tags: ['BigQuery', 'trocco', 'Looker Studio'],
  },
];
