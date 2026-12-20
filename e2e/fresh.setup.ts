import { test, expect } from "@playwright/test";
import { close, firstProfileId, readHits } from "../src/db/index.ts";

test.afterAll(close);

// #28: fresh.ts recreated the run's database, so no earlier run's hits are there before the first visit.
test("the run starts on a database with no hits", async () => {
  expect(await readHits((await firstProfileId())!, 0)).toEqual([]);
});
