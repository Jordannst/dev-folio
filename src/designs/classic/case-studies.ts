import { caseSlugs, portfolio, type Project } from "../../data/portfolio.ts";

export type CaseSlug = typeof caseSlugs[number];

type Story = {
  overview: string;
  problem: string;
  contribution: [before: string, emphasis: string, after: string];
};

const stories: Record<CaseSlug, Story> = {
  siaga: {
    overview: "A civic reporting app that lets people flag local issues and follow them through to resolution.",
    problem: "Reporting a damaged road is only the first step. Residents also need to know who is following up and what changed.",
    contribution: ["As a member of Stackhorizon Uvics, I worked on full-stack development and ", "AI integration", " for location-based reports and safety guidance."],
  },
  "contextual-rag-chat": {
    overview: "A chat app for asking questions about documents and exploring spreadsheets through charts.",
    problem: "A reader might know the exact term to look for, or only have a question in mind. A keyword search alone can miss passages that use different wording.",
    contribution: ["I combined ", "vector and full-text search", " to retrieve passages for the chatbot. I also worked on CSV and Excel analysis so readers can explore the numbers in a chart."],
  },
  "kassentix-pos": {
    overview: "A point-of-sale system for Indonesian small businesses that manage multiple stores.",
    problem: "A shop owner needs to know what each store has in stock as sales happen, even when they’re away from the register.",
    contribution: ["At KlabatDev, I worked on ", "real-time inventory sync", " and multi-store management for Kassentix. Owners can check stock across outlets and use AI analytics to explore sales."],
  },
  "klk-invoice-system": {
    overview: "An invoicing app that helps logistics teams turn groups of transactions into signed PDF invoices.",
    problem: "One invoice can cover several transactions. A billing team needs to see which items belong together and keep track of them after issuing the invoice.",
    contribution: ["I worked on ", "invoice grouping", " and transaction tracking, along with digital signature support and PDF export for the billing workflow."],
  },
  simpeg: {
    overview: "A closer look at how administrators set up leave approvals in the employee management system at LLDIKTI Wilayah XVI.",
    problem: "An administrator had to repeat the same setup for each employee in a unit. A single shared list of approvers would make individual exceptions hard to manage.",
    contribution: ["I built a way to ", "copy an approval chain", " from one employee to an entire unit. Each person keeps a separate configuration, so an administrator can change one employee’s approvers without affecting anyone else. I also maintained automated tests, static analysis and CI checks for SIMPEG."],
  },
};

type StudyProject = Pick<Project, "title" | "year" | "role" | "links" | "tags" | "award"> &
  Partial<Pick<Project, "image" | "previewVideo">>;

// This study documents a contribution from Experience, outside the filterable project catalog.
const simpeg: StudyProject = {
  title: "SIMPEG",
  year: "2026",
  role: "Software Engineer Intern (Full-Stack)",
  tags: ["Laravel", "PostgreSQL", "Tailwind CSS"],
  links: [{ label: "Pull request #177", url: "https://github.com/LLDIKTI-XVI-TEAM/SIMPEG/pull/177" }],
};

export function getCaseStudy(slug: string) {
  const key = caseSlugs.find(candidate => candidate === slug);
  if (!key) return;
  const project: StudyProject | undefined = key === "simpeg" ? simpeg : portfolio.projects.find(item => item.slug === key);
  if (!project) return;
  return { ...project, ...stories[key], slug: key };
}
