import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { caseSlugs, portfolio } from "../src/data/portfolio.ts";
import { getCaseStudy } from "../src/designs/classic/case-studies.ts";

test("Classic studies follow the public project order and reuse each project's media and links", () => {
  assert.deepEqual(caseSlugs, [...portfolio.projects.map(project => project.slug), "simpeg"]);
  for (const project of portfolio.projects) {
    const study = getCaseStudy(project.slug);
    assert.ok(study);
    assert.equal(study.title, project.title);
    assert.equal(study.image, project.image);
    assert.equal(study.previewVideo, project.previewVideo);
    assert.equal(study.award, project.award);
    assert.deepEqual(study.links, project.links);
    for (const src of [study.image, study.previewVideo]) {
      assert.ok(src && existsSync(new URL(`../public${src}`, import.meta.url)), `Missing showcase asset for ${project.slug}`);
    }
  }
});

test("SIAGA names the team listed in the official ProxoCoris results", () => {
  const study = getCaseStudy("siaga");
  assert.ok(study?.award);
  assert.equal(study.title, "SIAGA");
  assert.equal(study.award.team, "Stackhorizon Uvics");
  assert.ok(study.contributions[0].join("").includes(study.award.team));
  assert.equal(study.award.url, "https://www.proxocoris.com/id/winner/2026");
});

test("the existing internship URL summarizes both systems using only public sources", () => {
  const study = getCaseStudy("simpeg");
  assert.ok(study);
  assert.equal(study.title, "SIMPEG & SAKIP");
  assert.deepEqual(study.contributions.map(([, name]) => name), ["SIMPEG", "SAKIP"]);
  const [pulls, article] = study.links;
  const url = new URL(pulls.url);
  assert.equal(url.origin + url.pathname, "https://github.com/LLDIKTI-XVI-TEAM/SIMPEG/pulls");
  assert.equal(url.searchParams.get("q"), `is:pr is:merged author:${portfolio.profile.githubUsername}`);
  assert.equal(article.url, portfolio.experience.find(item => item.systems)?.sourceUrl);
  assert.equal(study.links.length, 2);
  assert.equal(study.previewVideo, undefined);
  assert.equal(study.image, undefined);
});

test("only exact public study slugs resolve", () => {
  for (const slug of ["", "SIAGA", "sakip", "constructor", "__proto__", "siaga/other"]) {
    assert.equal(getCaseStudy(slug), undefined);
  }
});
