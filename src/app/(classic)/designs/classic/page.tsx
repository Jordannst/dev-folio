import Image from "next/image";
import type { Metadata } from "next";
import { Suspense } from "react";
import { GitHubActivity } from "@/designs/classic/components/github-activity";
import { portfolio } from "@/data/portfolio";
import { CommandMenu } from "@/designs/classic/components/command-menu";
import { Experience } from "@/designs/classic/components/experience";
import { Projects } from "@/designs/classic/components/projects";
import { Footer, SectionHeading } from "@/designs/classic/components/site-frame";
import { PaperPlane } from "@/designs/classic/components/paper-plane";
import { PaperStar } from "@/designs/classic/components/paper-star";
import { Icon } from "@/designs/classic/components/icon";
import { Companion } from "@/designs/classic/components/companion";
import { SocialLinks } from "@/designs/classic/components/social-links";
import { SkillList } from "@/designs/classic/components/skill-list";
import { HanddrawnRole } from "@/designs/classic/components/handdrawn-role";
import { Reveal } from "@/designs/classic/components/reveal";
import { PageTransition } from "@/designs/classic/components/page-transition";
import { siteUrl } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };
// Static HTML from the CDN, regenerated on the GitHub calendar's own 6-hour cache cadence (src/lib/github.ts).
export const revalidate = 21600;

const intro = "I’m a fourth-year Computer Science student building full-stack applications for government institutions and small businesses.";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${siteUrl}/`,
  mainEntity: {
    "@type": "Person",
    name: portfolio.profile.name,
    alternateName: portfolio.profile.githubUsername,
    url: `${siteUrl}/`,
    image: new URL(portfolio.profile.avatar, siteUrl).href,
    description: intro,
    sameAs: portfolio.socials.map(social => social.url),
  },
};

export default function HomePage() {
  return <PageTransition><main id="main" className="site-shell">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <Companion />
    <PaperPlane />
    <header className="hero"><div className="hero-intro cross-line">
      <div className="avatar-frame"><span className="avatar-crop"><Image src={portfolio.profile.avatar} alt="Jordan Sutarto" width={696} height={932} priority sizes="(min-width: 640px) 138px, 96px" /></span></div>
      <div className="hero-identity"><h1 id="home" tabIndex={-1}>Hi, I’m {portfolio.profile.name} <svg className="name-verified" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5c1.2 0 1.8 1.4 2.8 1.8s2.4-.2 3.3.6.3 2.3.7 3.3 1.7 1.6 1.7 2.8c0 .8 1.5 1.1 1.5 2s-1.5 1.2-1.5 2c0 1.2-1.3 1.8-1.7 2.8s.2 2.5-.7 3.3-2.3.2-3.3.6S13.2 22.5 12 22.5s-1.8-1.4-2.8-1.8-2.4.2-3.3-.6-.3-2.3-.7-3.3S3.5 15.2 3.5 14C3.5 13.2 2 12.9 2 12s1.5-1.2 1.5-2c0-1.2 1.3-1.8 1.7-2.8s-.2-2.5.7-3.3 2.3-.2 3.3-.6S10.8 1.5 12 1.5Z"/><path d="m8 12 2.5 2.5 5.5-6" fill="none" stroke="var(--background)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></h1>
        <p><HanddrawnRole>Full-stack developer</HanddrawnRole> · {portfolio.profile.location}</p>
      </div>
      <CommandMenu />
    </div>
    <p className="bio">{intro}</p>
    <div className="hero-actions">
      <a href="#projects" className="button work-cta"><span className="button-face">View my work <Icon name="down" /></span></a>
      <a href={`mailto:${portfolio.profile.email}`} className="button hero-cta"><span className="button-face">Get in touch <Icon name="arrow" /></span></a>
      <SocialLinks socials={portfolio.socials} profile={portfolio.profile} />
    </div>
    </header>
    <Reveal className="experience-section" aria-labelledby="experience">
      <SectionHeading id="experience">Experience</SectionHeading>
      <Experience items={portfolio.experience} />
    </Reveal>
    <Reveal className="projects-section" aria-labelledby="projects">
      <Projects projects={portfolio.projects} />
    </Reveal>
    <Reveal className="skills-section" aria-labelledby="skills">
      <svg className="paper-scribble" viewBox="0 0 150 125" aria-hidden="true">
        <path className="paper-path" d="M-6 24C89 15 113 111 62 93C21 77 85 21 122 53" />
        <PaperStar x={133} y={60} scale={1.1} />
        <PaperStar x={117} y={78} scale={.53} />
      </svg>
      <SectionHeading id="skills">Skills</SectionHeading>
      <SkillList skills={portfolio.skills} />
    </Reveal>
    <Reveal className="github-section" aria-labelledby="github"><SectionHeading id="github">GitHub Activity</SectionHeading><Suspense fallback={<p role="status" className="muted">Loading GitHub activity…</p>}><GitHubActivity /></Suspense></Reveal>
    <Footer />
  </main></PageTransition>;
}
