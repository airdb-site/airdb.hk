import { test } from "node:test";
import assert from "node:assert/strict";
import { allPages, routeFor, capabilityStates } from "../src/site/model.ts";
import { copy, validateCopy } from "../src/site/index.ts";
test("language navigation preserves deep topics and generates unique canonical paths", () => {
  assert.equal(
    routeFor("zh-hant", "article"),
    "/zh-hant/research/ai-cross-border-payments/",
  );
  assert.equal(routeFor("en", "home"), "/");
  assert.equal(allPages().length, 24);
  assert.equal(new Set(allPages().map((p) => p.path)).size, 24);
});
test("capabilities cannot advertise unbuilt services as available", () => {
  assert.deepEqual(capabilityStates, {
    orchestration: "planned",
    authorization: "planned",
    reconciliation: "planned",
    agent: "exploring",
  });
});
test("complete translations pass validation", () =>
  assert.doesNotThrow(() => validateCopy(copy)));
test("missing localized page prevents publication", () => {
  const v = structuredClone(copy);
  delete (v["zh-hant"].pages as any).trust;
  assert.throws(() => validateCopy(v), /trust/);
});
test("empty development notice prevents publication", () => {
  const v = structuredClone(copy);
  v.en.ui.notice = "";
  assert.throws(() => validateCopy(v), /notice/);
});

test("an untranslated or incomplete case study prevents publication", () => {
  const missing = structuredClone(copy);
  delete missing["zh-hant"].pages.solutions.sections.find(s => s.id === "trade")!.caseStudy;
  assert.throws(() => validateCopy(missing), /trade.caseStudy/);
  const incomplete = structuredClone(copy);
  incomplete["zh-hans"].pages.solutions.sections.find(s => s.id === "agent")!.caseStudy!.exception = "";
  assert.throws(() => validateCopy(incomplete), /caseStudy.exception/);
});

for (const [label, remove] of [
  [
    "primary CTA",
    (v: typeof copy) => {
      delete (v.en.ui as Partial<typeof v.en.ui>).primary;
    },
  ],
  [
    "flow caption",
    (v: typeof copy) => {
      delete (v.en.ui as Partial<typeof v.en.ui>).flowTitle;
    },
  ],
  [
    "capability title",
    (v: typeof copy) => {
      delete (
        v["zh-hant"].capabilities.agent as Partial<
          typeof v.en.capabilities.agent
        >
      ).title;
    },
  ],
  [
    "navigation label",
    (v: typeof copy) => {
      delete (v["zh-hans"].nav as Partial<typeof v.en.nav>).developers;
    },
  ],
  [
    "status label",
    (v: typeof copy) => {
      delete (v.en.ui.status as Partial<typeof v.en.ui.status>).planned;
    },
  ],
  [
    "flow steps",
    (v: typeof copy) => {
      v.en.ui.flow = [];
    },
  ],
] as const) {
  test(`missing ${label} prevents publication`, () => {
    const value = structuredClone(copy);
    remove(value);
    assert.throws(() => validateCopy(value), /Missing content/);
  });
}

test("each locale includes online checkout, agent authorization and trade reconciliation", () => {
  for (const t of Object.values(copy)) {
    const cases = t.pages.solutions.sections.filter(s => s.caseStudy);
    assert.deepEqual(cases.map(s => s.id), ["online", "agent", "trade"]);
    for (const item of cases) {
      assert.ok(item.paragraphs[1]);
      assert.equal(item.bullets?.length, 5);
    }
  }
  const incomplete = structuredClone(copy);
  incomplete.en.pages.solutions.sections = incomplete.en.pages.solutions.sections.filter(s => s.id !== "online");
  assert.throws(() => validateCopy(incomplete), /online.caseStudy/);
});
