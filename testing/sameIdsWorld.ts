/**
 * Imported first by __tests__/templateRunSameIds.test.ts: the stand-in Supernote of __tests__/templateRun.test.ts then
 * gives each item the same uuid on every read, so its tests run once in each world (TASK-0096, "Ids are made per read").
 */
(globalThis as {templateStandInSameIds?: boolean}).templateStandInSameIds = true;

export {};
