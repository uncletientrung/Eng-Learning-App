import createExamDraftApi from "./examDraftApi";

export const {
  get: getReadingDraft,
  save: saveReadingDraft,
  saveOnExit: saveReadingDraftOnExit,
  restart: restartReadingDraft,
  wait: waitForReadingDraft,
} = createExamDraftApi("reading", "Reading");
