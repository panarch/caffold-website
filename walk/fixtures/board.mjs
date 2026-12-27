// Still plates come from Caffold. Only the local synthetic workspace advances.
import assert from "node:assert/strict";

export async function studioBoard({
  browser,
  url,
  choose: T,
  task,
  id,
  meta,
  pm,
  qa,
  bots,
  pageFor,
  enter,
  scene,
  activeListTask,
  canonicalTaskState,
  expect,
}) {
  const { page, json } = await pageFor(browser, url, 1424, 770);
  await json("**/api/workspaces/*/closed-issues*", { issues: [], nextCursor: null });
  await enter(page, json, []);
  await page.getByRole("button", { name: T("Board"), exact: true }).click();
  await page.waitForFunction(
    () => window.__botBoardSource?.readyState === 1 && window.__botScheduleListSource?.readyState === 1,
  );
  const host = page.locator("caffold-issue-graph");
  const labels = [
    ["Done", "green"],
    ["Review", "amber"],
    ["Queued", "gray"],
    ["Testing", "sky"],
    ["Working", "indigo"],
    ["Event", "violet"],
    ["QA", "sky"],
    ["Art", "pink"],
    ["Build", "teal"],
    ["Live", "amber"],
    ["Design", "violet"],
    ["Patch", "indigo"],
  ].map(([en, color], i) => ({
    name: T(en),
    labelId: id(300 + i),
    sectionId: i < 5 ? "state" : "area",
    position: i < 5 ? i : i - 5,
    color,
  }));
  const labelSections = ["state", "area"].map((sectionId, position) => ({
    name: position ? "Area" : "Status",
    position,
    sectionId,
  }));
  const path = "/workspaces/" + pm.workspaceId + "/board?";
  const boxes = [
    ["Saturday event", "indigo"],
    ["Lake art", "pink"],
    ["Night fishing", "violet"],
    ["Launch", "teal"],
    ["Audio", "blue"],
    ["Builds", "amber"],
    ["Diagnostics", "green"],
  ].map(([en, color], i) => ({
    name: T(en),
    boxId: id(450 + i),
    color,
    position: i,
    path: path + "box=" + id(450 + i),
  }));
  const lists = [
    ["In review", "amber"],
    ["Done", "green"],
  ].map(([en, color], i) => ({
    name: T(en),
    color,
    listId: id(400 + i),
    position: i,
    column: 2 + i,
    row: 2,
    rowSpan: 3,
    parentBoxId: boxes[0].boxId,
    joinLeft: !!i,
    path: path + "list=" + id(400 + i),
  }));
  const issue = (n) => id(200 + n);
  const schedules = [
    [7, "Saturday 10 am"],
    [8, "After launch"],
    [26, "Every night"],
  ].map(([n, en], i) => ({
    scheduleId: id(810 + i),
    issueId: issue(n),
    name: T(en),
    startLocal: "2026-12-26T" + [10, 11, 23][i] + ":00",
    timeZone: "Asia/Seoul",
    nextRunAt: "2026-12-26T" + ["01", "02", "14"][i] + ":00Z",
    recurrence: null,
    prompt: "Check event status.",
  }));
  function snapshot(step) {
    const done = step > 0,
      fixed = step > 1,
      requested = step > 2,
      testing = step > 3,
      passed = step > 4;
    const issues = [],
      tasks = [],
      edges = [];
    const add = (n, en, x, y, group, state, area, work, owner, live = false) => {
      const job = work ? task(100 + n, T(work)) : null;
      if (job)
        tasks.push(
          activeListTask(
            live
              ? {
                  ...job,
                  ...canonicalTaskState("active", {
                    turnId: "run-" + n,
                    startedAtMs: Date.parse("2026-12-25T07:13:54Z"),
                  }),
                }
              : job,
          ),
        );
      const list = x == null;
      issues.push({
        issueId: issue(n),
        title: T(en),
        botId: owner?.botId ?? null,
        taskId: job?.taskId ?? null,
        labelIds: [labels[state].labelId, labels[area].labelId],
        boxId: list ? null : boxes[group].boxId,
        listId: list ? lists[y].listId : null,
        listPosition: list ? issues.filter((v) => v.listId === lists[y].listId).length : null,
        closedAt: null,
        path: path + "issue=" + issue(n),
        column: x,
        row: list ? null : y,
      });
    };
    add(0, "Translations", null, +done, null, done ? 0 : 1, 5, "Event copy", null, !done);
    add(1, "Store banner", null, 0, null, 1, 7, "Banner art");
    add(2, "Patch notes", null, 0, null, 1, 5, "Release copy", null, true);
    add(3, "Prize icons", null, 1, null, 0, 7, "Treasure chest");
    add(4, "Scoring", null, 1, null, 0, 5, "Top scores");
    add(27, "Daily catch", null, 0, null, 1, 5, "Spawn rate");
    add(28, "Event badge", null, 1, null, 0, 7, "Badge art");
    add(29, "Push copy", null, 0, null, 1, 9, "Proofread");
    add(5, "Double rewards", 4, 2, 0, fixed ? 0 : 4, 11, "Reward fix", null, !fixed);
    if (requested)
      add(
        6,
        "Reconnect",
        5,
        2,
        0,
        passed ? 0 : testing ? 3 : 2,
        6,
        "Reconnect twice",
        qa,
        testing && !passed,
      );
    add(7, "Open event", 4, 3, 0, 2, 9, "Launch check");
    add(8, "Claim logs", 5, 3, 0, 2, 9, "Verify claims");
    add(9, "Event build", 4, 4, 0, 4, 8, "Build 1.4.2", null, true);
    add(10, "Save data", 5, 4, 0, fixed ? 0 : 3, 6, "Migrate saves", null, !fixed);
    add(11, "Fish atlas", 0, 2, 1, 4, 7, "Pixel sprites", bots[2], true);
    add(12, "Dock lights", 1, 2, 1, 0, 7);
    add(13, "Ripples", 1, 3, 1, 1, 7, "Loop frames");
    add(14, "Rod poses", 0, 3, 1, 0, 7);
    add(15, "Cast timing", 2, 1, 2, 1, 10, "Playtest");
    add(16, "Hidden fish", 3, 1, 2, 4, 10, "Night rules", pm);
    add(17, "Rare catches", 4, 1, 2, 2, 10);
    add(18, "Reminders", 6, 2, 3, 2, 9, "Local time");
    add(19, "Shop rotation", 6, 3, 3, 4, 9, "Daily items", null, true);
    add(20, "Help page", 7, 2, 3, 1, 9, "Check copy", bots[3]);
    add(21, "Water loop", 2, 5, 4, 0, 7);
    add(22, "Reel clicks", 3, 5, 4, 1, 7);
    add(23, "iOS", 4, 5, 5, 4, 8, "Device lab", null, true);
    add(24, "Android", 5, 5, 5, 0, 8);
    add(25, "Session errors", 6, 4, 6, 3, 6, "Network QA");
    add(26, "Server health", 7, 4, 6, 0, 9);
    for (const [a, b] of [
      [5, 6],
      [7, 8],
      [9, 10],
      [11, 12],
      [12, 13],
      [15, 16],
      [18, 20],
      [18, 19],
      [21, 22],
      [25, 26],
    ])
      if (b !== 6 || requested) edges.push({ sourceNodeId: issue(a), targetNodeId: issue(b), labelId: null });
    return { workspaceId: pm.workspaceId, issues, boxes, labels, labelSections, lists, edges, tasks };
  }
  const frames = [];
  for (let step = 0; step <= 5; step++) {
    const graph = snapshot(step);
    await page.evaluate(
      ({ graph, schedules }) => {
        window.__botScheduleListSource.emit("workspace-schedule-list-snapshot", {
          workspaceId: graph.workspaceId,
          schedules,
        });
        window.__botBoardSource.emit("workspace-board-snapshot", graph);
      },
      { graph, schedules },
    );
    await expect(host.locator(".sheet[data-ready]")).toBeVisible();
    await expect(host.locator("path.wire")).toHaveCount(graph.edges.length);
    await page.waitForTimeout(360);
    const node = host.locator('[data-issue="' + issue(5) + '"]').first();
    for (let j = 0; j < 2; j++) {
      const b = await node.boundingBox();
      await host
        .locator(".viewport")
        .first()
        .evaluate((el, [x, y]) => el.scrollBy(x, y), [b.x - 832, b.y - 216]);
      await page.waitForTimeout(170);
    }
    const layout = await host.evaluate((el) => {
      const root = el.shadowRoot,
        box = (el) => {
          const { x, y, width: w, height: h } = el.getBoundingClientRect();
          return { x, y, w, h };
        };
      const cards = {},
        spin = [];
      for (const e of root.querySelectorAll("[data-issue]")) {
        const n = +e.dataset.issue.slice(-4) - 200;
        cards[n] = box(e);
        const part = e.querySelector("caffold-board-list-item")?.shadowRoot ?? e;
        for (const link of part.querySelectorAll(".schedule")) cards[n].calendar = true;
      }
      function visit(root) {
        for (const e of root.querySelectorAll("*")) {
          if (e.shadowRoot) visit(e.shadowRoot);
          if (!e.classList.contains("task-status-spinner")) continue;
          let p = e;
          while (p && !p.dataset.issue) p = p.parentElement ?? p.getRootNode()?.host;
          const a = box(e),
            s = getComputedStyle(e);
          if (a.w && p)
            spin.push({
              n: +p.dataset.issue.slice(-4) - 200,
              x: a.x + a.w / 2,
              y: a.y + a.h / 2,
              r: a.w / 2,
              stroke: parseFloat(s.borderTopWidth),
              color: s.borderTopColor,
            });
        }
      }
      visit(root);
      return { cards, spin, items: [...root.querySelectorAll(".list-frame .items")].map(box) };
    });
    frames.push(layout);
    assert.equal(Object.keys(layout.cards).length, graph.issues.length);

    await scene(page, "board" + step, ".task-status-spinner {visibility:hidden!important}");
    if (step === 0)
      await scene(
        page,
        "shelves",
        ".task-status-spinner,.list-frame [data-issue] {visibility:hidden!important}",
      );
  }
  meta.board = frames;
  await page.context().close();
}
