import type { Metadata } from "next";
import { CommandMenu } from "@/designs/classic/components/command-menu";
import { Icon } from "@/designs/classic/components/icon";
import { Leaf } from "@/designs/classic/components/leaf";
import { MissingPage } from "@/designs/classic/components/missing-page";
import styles from "@/designs/classic/components/missing-page.module.css";
import { socialPreview } from "@/lib/seo";
import RootLayout from "./layout";

export const metadata: Metadata = { title: `Page not found | ${socialPreview.siteName}` };

// Shown for unmatched URLs and unknown project slugs. Next.js renders it without the root layout, so it brings that layout along.
export default function GlobalNotFound() {
  return <RootLayout>
    <main id="main" className={`site-shell archive-shell ${styles.shell}`}>
      <header className="archive-header cross-line">
        <div>
          <h1 id="home" tabIndex={-1}>Page <span className={styles.not}>not<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M1 12C22 6 58 13 99 5" pathLength={1} /><path d="M96 10C66 9 40 17 8 14" pathLength={1} />
          </svg></span> found</h1>
          <CommandMenu />
        </div>
        <p className={styles.lead}>
          <span>It was here a second ago. Pogo is on it.</span>
          <span>Caught! It was blank the whole time. Try one of these instead.</span>
        </p>
      </header>
      <Leaf className="hero-leaf" />
      <MissingPage />
      <nav className={`cross-line ${styles.actions}`} aria-label="Ways back">
        <a className="button work-cta" href="/"><Icon name="back" /> Back home</a>
        <a className="button hero-cta" href="/projects"><span className="button-face">View projects <Icon name="arrow" /></span></a>
      </nav>
    </main>
  </RootLayout>;
}
