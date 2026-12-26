import { caseSlugs, lldiktiArticle, portfolio, type Project } from "../../data/portfolio.ts";

export type CaseSlug = typeof caseSlugs[number];

type Story = {
  overview: string;
  problem: string;
  contributions: [before: string, emphasis: string, after: string][];
};

const stories: Record<CaseSlug, Story> = {
  siaga: {
    overview: "A civic reporting app that lets people flag local issues and follow them through to resolution.",
    problem: "Reporting a damaged road is only the first step. Residents also need to know who is following up and what changed.",
    contributions: [["As a member of Stackhorizon Uvics, I worked on full-stack development and ", "AI integration", " for location-based reports and safety guidance."]],
  },
  "contextual-rag-chat": {
    overview: "A chat app for asking questions about documents and exploring spreadsheets through charts.",
    problem: "A reader might know the exact term to look for, or only have a question in mind. A keyword search alone can miss passages that use different wording.",
    contributions: [["I combined ", "vector and full-text search", " to retrieve passages for the chatbot. I also worked on CSV and Excel analysis so readers can explore the numbers in a chart."]],
  },
  "sorea-umkm-agent": {
    overview: "An AI agent that lets a small food and beverage business take orders, record finances and publish Instagram posts from chat.",
    problem: "Orders come in through chat, expenses get noted somewhere else, and promotion waits until someone has time. A small shop has to keep up with all three by hand.",
    contributions: [
      ["I led a team of five in our Artificial Intelligence course and built the ", "OpenClaw agent", ". It takes orders in chat, sends a Pakasir QRIS code for each one (demo transactions), records finances and publishes Instagram posts with AI-generated images."],
      ["I also built the ", "dashboard", " where the owner follows orders, income and expenses. When the agent records an expense, the totals update without a refresh."],
    ],
  },
  "kassentix-pos": {
    overview: "A point-of-sale system for Indonesian small businesses that manage multiple stores.",
    problem: "A shop owner needs to know what each store has in stock as sales happen, even when they’re away from the register.",
    contributions: [["At KlabatDev, I worked on ", "real-time inventory sync", " and multi-store management for Kassentix. Owners can check stock across outlets and use AI analytics to explore sales."]],
  },
  "klk-invoice-system": {
    overview: "An invoicing app that helps logistics teams turn groups of transactions into signed PDF invoices.",
    problem: "One invoice can cover several transactions. A billing team needs to see which items belong together and keep track of them after issuing the invoice.",
    contributions: [["I worked on ", "invoice grouping", " and transaction tracking, along with digital signature support and PDF export for the billing workflow."]],
  },
  simpeg: {
    overview: "At LLDIKTI Wilayah XVI, I worked on two web apps for managing employee records and tracking institutional performance.",
    problem: "Changing who approves leave shouldn’t reroute a pending request. Revising a performance target shouldn’t erase the original.",
    contributions: [
      ["In ", "SIMPEG", ", I added duplicate checks for imported employee records and built tools to manage leave balances and approvals. Each request keeps its original approval chain."],
      ["In ", "SAKIP", ", I built tools to set annual targets, submit action plans and report progress. Reviewers can trace changes to targets and revisit earlier submissions."],
    ],
  },
};

type StudyProject = Pick<Project, "title" | "year" | "role" | "links" | "tags" | "award"> &
  Partial<Pick<Project, "image" | "previewVideo">>;

// Keep the original SIMPEG URL for the internship summary linked from Experience.
const internship: StudyProject = {
  title: "SIMPEG & SAKIP",
  year: "2026",
  role: "Software Engineer Intern (Full-Stack)",
  tags: ["Laravel", "PostgreSQL", "Tailwind CSS"],
  links: [
    { label: "SIMPEG PRs", url: `https://github.com/LLDIKTI-XVI-TEAM/SIMPEG/pulls?q=is%3Apr+is%3Amerged+author%3A${portfolio.profile.githubUsername}` },
    { label: "LLDIKTI article", url: lldiktiArticle },
  ],
};

export function getCaseStudy(slug: string) {
  const key = caseSlugs.find(candidate => candidate === slug);
  if (!key) return;
  const project: StudyProject | undefined = key === "simpeg" ? internship : portfolio.projects.find(item => item.slug === key);
  if (!project) return;
  return { ...project, ...stories[key], slug: key };
}
