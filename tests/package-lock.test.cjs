const assert = require("node:assert/strict");
const test = require("node:test");
const packageLock = require("../package-lock.json");

test("package lock uses portable public npm tarball URLs", () => {
  const resolvedUrls = Object.values(packageLock.packages)
    .map((entry) => entry.resolved)
    .filter((value) => typeof value === "string");

  assert.ok(resolvedUrls.length > 0, "the lockfile should include resolved packages");
  for (const resolvedUrl of resolvedUrls) {
    const url = new URL(resolvedUrl);
    assert.equal(url.protocol, "https:");
    assert.equal(url.hostname, "registry.npmjs.org");
  }
});
