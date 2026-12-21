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

test("SIMPEG points to the public leave approval contribution without a placeholder showcase", () => {
  const study = getCaseStudy("simpeg");
  assert.ok(study);
  assert.equal(study.links[0].url, "https://github.com/LLDIKTI-XVI-TEAM/SIMPEG/pull/177");
  assert.equal(study.previewVideo, undefined);
  assert.equal(study.image, undefined);
});

test("only exact public study slugs resolve", () => {
  for (const slug of ["", "SIAGA", "sakip", "constructor", "__proto__", "siaga/other"]) {
    assert.equal(getCaseStudy(slug), undefined);
  }
});
