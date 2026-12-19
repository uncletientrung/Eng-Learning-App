import createExamDraftApi from "./examDraftApi";

export const {
  get: getListeningDraft,
  save: saveListeningDraft,
  saveOnExit: saveListeningDraftOnExit,
  restart: restartListeningDraft,
  wait: waitForListeningDraft,
} = createExamDraftApi("listening", "Listening");
