import test from "node:test";
import assert from "node:assert/strict";
import "../assets/js/planner-model.js";

const planner = globalThis.JSGPlanner;
test("savings calculation separates goal from income and spending", () => {
    const goal = planner.goal({ targetAmount: 100000, savedTotal: 20000, incomeTotal: 999999, expenseTotal: 80000, targetDate: "2026-11-03", currency: "JPY" }, "2026-09-03");
    assert.equal(goal.remaining, 80000);
    assert.equal(goal.days, 61);
    assert.equal(goal.months, 2);
    assert.equal(goal.monthly, 40000);
    assert.equal(goal.progress, 20);
});
test("zero goals, missing dates, past dates and reached goals are handled", () => {
    assert.equal(planner.goal(null, "2026-09-03").monthly, null);
    assert.equal(planner.goal({ targetAmount: 0 }, "2026-09-03").progress, 0);
    assert.equal(planner.goal({ targetAmount: 100, targetDate: "2026-09-02" }, "2026-09-03").monthly, null);
    assert.equal(planner.goal({ targetAmount: 100, savedTotal: 120, targetDate: "2026-09-03" }, "2026-09-03").monthly, 0);
    assert.equal(planner.goal({ targetAmount: 100, savedTotal: 99.99 }, "2026-09-03").progress, 99);
    assert.equal(planner.goal({ targetAmount: 100, savedTotal: 120 }, "2026-09-03").progress, 100);
});
test("monthly amounts round upwards using currency precision", () => {
    const plan = { targetAmount: 100.01, savedTotal: 0, targetDate: "2026-11-03", currency: "USD" };
    assert.equal(planner.goal(plan, "2026-09-03").monthly, 50.01);
    assert.equal(planner.goal({ targetDate: "2026-02-28" }, "2026-01-31").months, 1);
});
test("task filters respect completion, deadline and non-mutating order", () => {
    const items = [{ id: "done", completed: true, dueDate: "2026-01-01" }, { id: "later", completed: false }, { id: "next", completed: false, dueDate: "2026-09-04" }, { id: "late", completed: false, dueDate: "2026-09-02" }];
    assert.deepEqual(planner.tasks(items, "open", "2026-09-03").map((item) => item.id), ["late", "next", "later"]);
    assert.deepEqual(planner.tasks(items, "overdue", "2026-09-03").map((item) => item.id), ["late"]);
    assert.equal(items[0].id, "done");
});
test("saved and transaction searches combine with category filters", () => {
    const saved = [{ title: "Kyoto school", itemType: "study", metadata: { city: "Kyoto" } }, { title: "Kyoto park", itemType: "place" }];
    assert.equal(planner.saved(saved, "schools", " KYOTO ").length, 1);
    assert.equal(planner.saved(saved, "places", "park").length, 1);
    assert.equal(planner.entries([{ category: "Rent", entryType: "expense", note: "Kyoto" }], "expense", "kyoto").length, 1);
    assert.equal(planner.entries([{ category: "Rent", entryType: "expense" }], "income").length, 0);
});
test("external saved links reject executable URLs and embedded credentials", () => {
    for (const value of ["javascript:alert(1)", "data:text/html,test", "file:///etc/passwd", "//example.com", "https://user:password@example.com", {}, null]) assert.equal(planner.safeLink(value), null);
    assert.equal(planner.safeLink("https://example.com/school"), "https://example.com/school");
});
test("CSV quotes cells and neutralizes spreadsheet formulas", () => {
    const csv = planner.csv([["=HYPERLINK(1)", "  +1+2", "@SUM(1)", "-1+1", "a,b", 'a"b', "line\nbreak", 123]]);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.ok(csv.includes('"\'=HYPERLINK(1)"'));
    assert.ok(csv.includes('"\'  +1+2"'));
    assert.ok(csv.includes('"a""b"'));
    assert.ok(csv.includes('"line\nbreak"'));
});
