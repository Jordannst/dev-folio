import { Fragment } from "react";
import Image from "next/image";
import { portfolio, type Project } from "@/data/portfolio";
import { Icon } from "./icon";
import { BackToTop } from "./site-controls";
import { Leaf } from "./leaf";

export { Leaf };

export function AwardLink({ award }: { award: NonNullable<Project["award"]> }) {
  const results = `Official ${award.category} results for ${award.team}`;
  return <a className="award-link" href={award.url} target="_blank" rel="noopener noreferrer"
    title={results} aria-label={`${award.label}. ${results} (opens in a new tab)`}>
    {award.label} <Icon name="arrow" />
  </a>;
}

export function SectionHeading({ id, children }: { id: string; children: string }) {
  return <div className="section-heading cross-line"><h2 id={id} tabIndex={-1}>{children.split(" ").map((word, index) => <Fragment key={index}>{index > 0 && " "}<span className="heading-word" style={{ "--i": index } as React.CSSProperties}>{word}</span></Fragment>)}</h2></div>;
}

export function Footer() {
  return <footer className="footer cross-line">
    <Leaf className="footer-edge-leaf" />
    <Image className="leaf footer-leaf" src="/images/footer-glass-leaf.webp" alt="" width={360} height={352} />
    <h2 id="contact" tabIndex={-1}>{portfolio.profile.name}</h2>
    <p>Building practical apps &amp; thoughtful experiences <span aria-hidden="true">✧</span></p>
    <a className="button contact-button" href={`mailto:${portfolio.profile.email}`}><span className="button-face">Get in touch <Icon name="arrow" /></span></a>
    <BackToTop />
  </footer>;
}
