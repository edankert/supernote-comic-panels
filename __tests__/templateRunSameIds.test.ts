/**
 * The tests of templateRun.test.ts once more, with a stand-in Supernote whose reads give each item the same uuid every
 * time (TASK-0096, "Ids are made per read"). templateRun.test.ts gives a new uuid on every read, as the tablet did for a
 * copy of the note. Both must pass: nothing the run proves may rest on the uuid.
 */
import '../testing/sameIdsWorld';
import './templateRun.test';
