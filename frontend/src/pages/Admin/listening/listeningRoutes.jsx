// Dùng các route này làm children của route /admin trong App.jsx.
import AdminListeningExercisePage from "./AdminListeningExercisePage.jsx";
import AdminListeningTestFormPage from "./AdminListeningTestFormPage.jsx";
import AdminListeningTestDetailPage from "./AdminListeningTestDetailPage.jsx";
import AdminListeningExerciseFormPage from "./AdminListeningExerciseFormPage.jsx";
import AdminListeningExerciseEditPage from "./AdminListeningExerciseEditPage.jsx";
import AdminListeningExerciseDetailPage from "./AdminListeningExerciseDetailPage.jsx";
import AdminListeningQuestionFormPage from "./AdminListeningQuestionFormPage.jsx";
import AdminListeningQuestionEditPage from "./AdminListeningQuestionEditPage.jsx";

export const listeningRoutes = [
  { path: "listening", Component: AdminListeningExercisePage },
  { path: "listening/create", Component: AdminListeningTestFormPage },
  { path: "listening/:testId", Component: AdminListeningTestDetailPage },
  { path: "listening/:testId/exercises/create", Component: AdminListeningExerciseFormPage },
  { path: "listening/:testId/exercises/:exerciseId/edit", Component: AdminListeningExerciseEditPage },
  { path: "listening/:testId/exercises/:exerciseId", Component: AdminListeningExerciseDetailPage },
  { path: "listening/:testId/exercises/:exerciseId/questions/create", Component: AdminListeningQuestionFormPage },
  { path: "listening/:testId/exercises/:exerciseId/questions/:questionId/edit", Component: AdminListeningQuestionEditPage },
];
