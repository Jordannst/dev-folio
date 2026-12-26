import type { Metadata } from "next";
import { CommandMenu } from "@/designs/classic/components/command-menu";
import { Icon } from "@/designs/classic/components/icon";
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
        <div><h1 id="home" tabIndex={-1}>Page not found</h1><CommandMenu /></div>
        <p className={styles.lead}>It was here a second ago. Pogo is on it.</p>
      </header>
      <MissingPage />
      <nav className={`cross-line ${styles.actions}`} aria-label="Ways back">
        <a className="button work-cta" href="/"><Icon name="back" /> Back home</a>
        <a className="button hero-cta" href="/projects"><span className="button-face">View projects <Icon name="arrow" /></span></a>
      </nav>
    </main>
  </RootLayout>;
}
