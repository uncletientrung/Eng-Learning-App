import { Routes, Route, Outlet, useLocation } from 'react-router-dom'
import { lazy, Suspense } from 'react'

import Home from './pages/Home'
import PremiumPage from './pages/Premium/PremiumPage'
import MainLayout from './components/layout/MainLayout'
import WritingLibrary from './pages/Writing/WritingLibrary'
import WritingTest from './pages/Writing/WritingTest'
import TranslationLandingPage from './pages/Translation/TranslationLandingPage'
import TranslationExerciseListPage from './pages/Translation/TranslationExerciseListPage'
import TranslationPracticePage from './pages/Translation/TranslationPracticePage'
import TranslationPageLayout from './components/layout/TranslationPageLayout'
import SpeakingLibrary from './pages/Speaking/SpeakingLibrary'
import SpeakingPart1 from './pages/Speaking/SpeakingPart1'
import SpeakingPart2 from './pages/Speaking/SpeakingPart2'
import SpeakingPart3 from './pages/Speaking/SpeakingPart3'
import GrammarLandingPage from './pages/Grammar/GrammarLandingPage'
import Theory from './pages/Grammar/Theory'
import ReadingLibrary from "./pages/Reading/ReadingLibrary.jsx";
import LoginPage from "./pages/Login/LoginPage.jsx";
import ListeningLibrary from "./pages/Listening/ListeningLibrary.jsx";
import ReadingResultRedirect from "./pages/Reading/ReadingResultRedirect.jsx";
import ReviewPage from "./pages/Reading/ReviewPage.jsx";
import RequireAuth from './components/layout/RequireAuth';
import RequireSubscription from './components/layout/RequireSubscription';
import ListeningResultPage from "./pages/Listening/ListeningResultPage.jsx";
import ListeningExamPage from "./pages/Listening/ListeningExamPage.jsx";
import RequireAdmin from "./components/layout/RequireAdmin";
import QuickNavigation from "./components/layout/QuickNavigation";
import ReadingExamPage from "./pages/Reading/ReadingExamPage.jsx";
import CallBackGooglePage from "./pages/Login/CallBackGooglePage.jsx";
import LinkAccountPage from "./pages/Login/LinkAccountPage.jsx";
import AdminListeningExercisePage from "./pages/admin/listening/AdminListeningExercisePage.jsx";
import AdminReadingExerciseEditPage from "./pages/admin/reading/AdminReadingExerciseEditPage.jsx";
import AdminListeningTestFormPage from "./pages/admin/listening/AdminListeningTestFormPage.jsx";
import AdminListeningTestDetailPage from "./pages/admin/listening/AdminListeningTestDetailPage.jsx";
import AdminListeningExerciseFormPage from "./pages/admin/listening/AdminListeningExerciseFormPage.jsx";
import AdminListeningExerciseEditPage from "./pages/admin/listening/AdminListeningExerciseEditPage.jsx";
import AdminListeningQuestionFormPage from "./pages/admin/listening/AdminListeningQuestionFormPage.jsx";
import AdminListeningExerciseDetailPage from "./pages/admin/listening/AdminListeningExerciseDetailPage.jsx";
import AdminListeningQuestionEditPage from "./pages/admin/listening/AdminListeningQuestionEditPage.jsx";
import AdminReadingSubmissionsPage from "./pages/admin/reading/AdminReadingSubmissionsPage.jsx";
import AdminReadingSubmissionDetailPage from "./pages/admin/reading/AdminReadingSubmissionDetailPage.jsx";
import AdminListeningSubmissionsPage from "./pages/admin/listening/AdminListeningSubmissionsPage.jsx";
import AdminListeningSubmissionDetailPage from "./pages/admin/listening/AdminListeningSubmissionDetailPage.jsx";
import ForgotPasswordPage from "./pages/Login/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/Login/ResetPasswordPage.jsx";
import AdminLoginPage from "./pages/Login/AdminLoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

const VocabularyDashboard = lazy(() => import('./pages/Vocabulary/VocabularyDashboard'))
const ProfilePage = lazy(() => import('./pages/Profile/ProfilePage'))
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"))
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"))
const AdminNotFoundPage = lazy(() => import("./pages/admin/AdminNotFoundPage"))
const AdminWritingExercisesPage = lazy(() => import("./pages/admin/writing/AdminWritingExercisesPage"))
const AdminWritingExerciseFormPage = lazy(() => import("./pages/admin/writing/AdminWritingExerciseFormPage"))
const AdminWritingExerciseDetailPage = lazy(() => import("./pages/admin/writing/AdminWritingExerciseDetailPage"))
const AdminWritingSubmissionsPage = lazy(() => import("./pages/admin/writing/AdminWritingSubmissionsPage.jsx"))
const AdminWritingSubmissionDetailPage = lazy(() => import("./pages/admin/writing/AdminWritingSubmissionDetailPage"))
const AdminTranslationGroupsPage = lazy(() => import("./pages/admin/translation/AdminTranslationGroupsPage"))
const AdminTranslationGroupFormPage = lazy(() => import("./pages/admin/translation/AdminTranslationGroupFormPage"))
const AdminTranslationGroupDetailPage = lazy(() => import("./pages/admin/translation/AdminTranslationGroupDetailPage"))
const AdminTranslationExerciseFormPage = lazy(() => import("./pages/admin/translation/AdminTranslationExerciseFormPage"))
const AdminTranslationExerciseDetailPage = lazy(() => import("./pages/admin/translation/AdminTranslationExerciseDetailPage"))
const AdminTranslationSubmissionsPage = lazy(() => import("./pages/admin/translation/AdminTranslationSubmissionsPage"))
const AdminTranslationSubmissionDetailPage = lazy(() => import("./pages/admin/translation/AdminTranslationSubmissionDetailPage"))
const AdminSpeakingExercisesPage = lazy(() => import("./pages/admin/speaking/AdminSpeakingExercisesPage"))
const AdminSpeakingExerciseFormPage = lazy(() => import("./pages/admin/speaking/AdminSpeakingExerciseFormPage"))
const AdminSpeakingExerciseDetailPage = lazy(() => import("./pages/admin/speaking/AdminSpeakingExerciseDetailPage"))
const AdminSpeakingSubmissionsPage = lazy(() => import("./pages/admin/speaking/AdminSpeakingSubmissionsPage"))
const AdminSpeakingSubmissionDetailPage = lazy(() => import("./pages/admin/speaking/AdminSpeakingSubmissionDetailPage"))
const AdminVocabularySetsPage = lazy(() => import("./pages/admin/vocabulary/AdminVocabularySetsPage"))
const AdminVocabularySetDetailPage = lazy(() => import("./pages/admin/vocabulary/AdminVocabularySetDetailPage"))
const AdminVocabularySetFormPage = lazy(() => import("./pages/admin/vocabulary/AdminVocabularySetFormPage"))
const AdminVocabularyWordFormPage = lazy(() => import("./pages/admin/vocabulary/AdminVocabularyWordFormPage"))
const AdminIdiomTopicsPage = lazy(() => import("./pages/admin/idioms/AdminIdiomTopicsPage"))
const AdminIdiomTopicDetailPage = lazy(() => import("./pages/admin/idioms/AdminIdiomTopicDetailPage"))
const AdminIdiomTopicFormPage = lazy(() => import("./pages/admin/idioms/AdminIdiomTopicFormPage"))
const AdminIdiomFormPage = lazy(() => import("./pages/admin/idioms/AdminIdiomFormPage"))
const AdminUsersPage = lazy(() => import("./pages/admin/users/AdminUsersPage"))
const AdminUserDetailPage = lazy(() => import("./pages/admin/users/AdminUserDetailPage"))
const AdminUserFormPage = lazy(() => import("./pages/admin/users/AdminUserFormPage"))
const AdminUserCreatePage = lazy(() => import("./pages/admin/users/AdminUserCreatePage"))
const AdminPaymentsPage = lazy(() => import("./pages/admin/payments/AdminPaymentsPage"))
const AdminPackagesPage = lazy(() => import("./pages/admin/packages/AdminPackagesPage"))
const AdminStatisticsPage = lazy(() => import("./pages/admin/statistics/AdminStatisticsPage"))
const AdminTopicsPage = lazy(() => import("./pages/admin/topics/AdminTopicsPage"))
const AdminTopicFormPage = lazy(() => import("./pages/admin/topics/AdminTopicFormPage"))
const AdminTopicDetailPage = lazy(() => import("./pages/admin/topics/AdminTopicDetailPage"))
const AdminReadingPage = lazy(() => import("./pages/admin/reading/AdminReadingExercisePage"))
const AdminGrammarPage = lazy(() => import("./pages/admin/grammar/AdminGrammarPage"))
const AdminGrammarCategoryPage = lazy(() => import("./pages/admin/grammar/AdminGrammarCategoryPage"))
const AdminGrammarCategoryFormPage = lazy(() => import("./pages/admin/grammar/AdminGrammarCategoryFormPage"))
const AdminGrammarLessonPage = lazy(() => import("./pages/admin/grammar/AdminGrammarLessonPage"))
const AdminReadingTestFormPage = lazy(() => import("./pages/admin/reading/AdminReadingTestFormPage"));
const AdminReadingTestDetailPage = lazy(() => import("./pages/admin/reading/AdminReadingTestDetailPage"));
const AdminReadingExerciseDetailPage = lazy(() => import("./pages/admin/reading/AdminReadingExerciseDetailPage"));
const AdminReadingExerciseFormPage = lazy(() => import("./pages/admin/reading/AdminReadingExerciseFormPage.jsx"));
const AdminReadingQuestionFormPage = lazy(() => import("./pages/admin/reading/AdminReadingQuestionFormPage.jsx"));
const AdminReadingQuestionEditPage = lazy(() => import("./pages/admin/reading/AdminReadingQuestionEditPage"))

// Mascot chuyển nhanh chỉ hiện ở trang chính của từng kỹ năng, không hiện ở trang con (làm bài, kết quả...).
const QUICK_NAVIGATION_PATHS = ['/writing', '/speaking', '/grammar', '/reading', '/listening', '/translation'];

function LearningLayout() {
  const { pathname } = useLocation();
  const showQuickNavigation = QUICK_NAVIGATION_PATHS.includes(pathname.replace(/\/+$/, ''));
  return <><Outlet />{showQuickNavigation && <QuickNavigation />}</>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route element={<RequireAuth />}>
        <Route path="/premium" element={<MainLayout><PremiumPage /><QuickNavigation /></MainLayout>} />
        <Route path="/profile" element={<MainLayout><Suspense fallback={<div className="min-h-screen bg-[#acd2ed] pt-32 text-center" role="status">Đang tải thông tin người dùng...</div>}><ProfilePage /></Suspense></MainLayout>} />
      </Route>
      <Route path="/login" element={<LoginPage/>}/>
      <Route path="/login-admin" element={<AdminLoginPage/>}/>
      <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
      <Route path="/reset-password" element={<ResetPasswordPage/>}/>
      <Route path="/auth/google/callback" element={<CallBackGooglePage/>}/>
      <Route path ="/link-account" element={<LinkAccountPage/>}/>
      <Route element={<RequireAuth />}>
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={
            <Suspense fallback={<div className="min-h-screen bg-slate-100 p-6" role="status">Đang tải khu vực quản trị...</div>}>
              <AdminLayout />
            </Suspense>
          }>
            <Route index element={<AdminDashboardPage />} />
            <Route path="writing" element={<AdminWritingExercisesPage />} />
            <Route path="writing/create" element={<AdminWritingExerciseFormPage />} />
            <Route path="writing/edit/:id" element={<AdminWritingExerciseFormPage />} />
            <Route path="writing/submissions" element={<AdminWritingSubmissionsPage />} />
            <Route path="writing/submissions/:id" element={<AdminWritingSubmissionDetailPage />} />
            <Route path="writing/:id" element={<AdminWritingExerciseDetailPage />} />
            <Route path="translation" element={<AdminTranslationGroupsPage />} />
            <Route path="translation/create" element={<AdminTranslationGroupFormPage />} />
            <Route path="translation/submissions" element={<AdminTranslationSubmissionsPage />} />
            <Route path="translation/submissions/:id" element={<AdminTranslationSubmissionDetailPage />} />
            <Route path="translation/:groupId" element={<AdminTranslationGroupDetailPage />} />
            <Route path="translation/:groupId/edit" element={<AdminTranslationGroupFormPage />} />
            <Route path="translation/:groupId/exercises/create" element={<AdminTranslationExerciseFormPage />} />
            <Route path="translation/:groupId/exercises/:exerciseId" element={<AdminTranslationExerciseDetailPage />} />
            <Route path="translation/:groupId/exercises/:exerciseId/edit" element={<AdminTranslationExerciseFormPage />} />
            <Route path="speaking" element={<AdminSpeakingExercisesPage />} />
            <Route path="speaking/create" element={<AdminSpeakingExerciseFormPage />} />
            <Route path="speaking/edit/:id" element={<AdminSpeakingExerciseFormPage />} />
            <Route path="speaking/submissions" element={<AdminSpeakingSubmissionsPage />} />
            <Route path="speaking/submissions/:id" element={<AdminSpeakingSubmissionDetailPage />} />
            <Route path="speaking/:id" element={<AdminSpeakingExerciseDetailPage />} />
            <Route path="vocabulary" element={<AdminVocabularySetsPage />} />
            <Route path="vocabulary/create" element={<AdminVocabularySetFormPage />} />
            <Route path="vocabulary/:id" element={<AdminVocabularySetDetailPage />} />
            <Route path="vocabulary/:id/edit" element={<AdminVocabularySetFormPage />} />
            <Route path="vocabulary/:id/words/create" element={<AdminVocabularyWordFormPage />} />
            <Route path="vocabulary/:id/words/:wordId/edit" element={<AdminVocabularyWordFormPage />} />
            <Route path="idioms" element={<AdminIdiomTopicsPage />} />
            <Route path="idioms/create" element={<AdminIdiomTopicFormPage />} />
            <Route path="idioms/:id" element={<AdminIdiomTopicDetailPage />} />
            <Route path="idioms/:id/edit" element={<AdminIdiomTopicFormPage />} />
            <Route path="idioms/:id/idioms/create" element={<AdminIdiomFormPage />} />
            <Route path="idioms/:id/idioms/:idiomId/edit" element={<AdminIdiomFormPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="packages" element={<AdminPackagesPage />} />
            <Route path="statistics" element={<AdminStatisticsPage />} />
            <Route path="users/create" element={<AdminUserCreatePage />} />
            <Route path="users/:id/edit" element={<AdminUserFormPage />} />
            <Route path="users/:id" element={<AdminUserDetailPage />} />
            <Route path="topics" element={<AdminTopicsPage />} />
            <Route path="topics/create" element={<AdminTopicFormPage />} />
            <Route path="topics/:id/edit" element={<AdminTopicFormPage />} />
            <Route path="topics/:id" element={<AdminTopicDetailPage />} />
            <Route path="reading" element={<AdminReadingPage />} />
            <Route path="reading/submissions" element={<AdminReadingSubmissionsPage/>}/>
            <Route path="reading/submissions/:id" element={<AdminReadingSubmissionDetailPage/>}/>
            <Route path="grammar" element={<AdminGrammarPage />} />
            <Route path="grammar/create" element={<AdminGrammarCategoryFormPage />} />
            <Route path="grammar/:categoryId" element={<AdminGrammarCategoryPage />} />
            <Route path="grammar/:categoryId/edit" element={<AdminGrammarCategoryFormPage />} />
            <Route path="grammar/lessons/new" element={<AdminGrammarLessonPage />} />
            <Route path="grammar/lessons/:id" element={<AdminGrammarLessonPage />} />
            <Route path="reading/:testId" element={<AdminReadingTestDetailPage />} />
            <Route path="reading/create" element={<AdminReadingTestFormPage />} />
            <Route path="reading/:testId/exercises/create" element={<AdminReadingExerciseFormPage />} />
            <Route path="reading/:testId/exercises/:exerciseId" element={<AdminReadingExerciseDetailPage />} />
            <Route path="reading/:testId/exercises/:exerciseId/edit" element={<AdminReadingExerciseEditPage />} />
            <Route path="reading/:testId/exercises/:exerciseId/questions/create" element={<AdminReadingQuestionFormPage />} />
            <Route path="reading/:testId/exercises/:exerciseId/questions/:questionId/edit" element={<AdminReadingQuestionEditPage/>} />
            <Route path="listening" element={<AdminListeningExercisePage />} />
            <Route path="listening/submissions" element={<AdminListeningSubmissionsPage/>}/>
            <Route path="listening/submissions/:id" element={<AdminListeningSubmissionDetailPage/>}/>
            <Route path="listening/create" element={<AdminListeningTestFormPage/>}/>
            <Route path="listening/:testId" element={<AdminListeningTestDetailPage/>}/>
            <Route path="listening/:testId/exercises/create" element={<AdminListeningExerciseFormPage/>}/>
            <Route path="listening/:testId/exercises/:exerciseId/edit" element={<AdminListeningExerciseEditPage/>}/>
            <Route path="listening/:testId/exercises/:exerciseId" element={<AdminListeningExerciseDetailPage/>}/>
            <Route path="listening/:testId/exercises/:exerciseId/questions/create" element={<AdminListeningQuestionFormPage/>}/>
            <Route path="listening/:testId/exercises/:exerciseId/questions/:questionId/edit" element={<AdminListeningQuestionEditPage/>}/>
            <Route path="*" element={<AdminNotFoundPage />} />
          </Route>
        </Route>
      </Route>
      <Route element={<LearningLayout />}>
        <Route element={<RequireSubscription skill="WRITING" />}>
          <Route path="/writing" element={<WritingLibrary />} />
          <Route path="/writing/:id" element={<WritingTest />} />
        </Route>
        <Route element={<RequireSubscription skill="SPEAKING" />}>
          <Route path="/speaking" element={<SpeakingLibrary />} />
          <Route path="/speaking/p1/:id" element={<SpeakingPart1 />} />
          <Route path="/speaking/p2/:id" element={<SpeakingPart2 />} />
          <Route path="/speaking/p3/:id" element={<SpeakingPart3 />} />
        </Route>
        <Route path="/grammar" element={<GrammarLandingPage />} />
        <Route element={<RequireSubscription skill="READING" />}>
          <Route path="/reading" element={<ReadingLibrary />} />
          <Route path="/reading/exam/:examid" element={<ReadingExamPage />} />
          <Route path="/reading/result/:submissionid" element={<ReadingResultRedirect />} />
          <Route path="/reading/result/:submissionid/review" element={<ReviewPage />} />
        </Route>
        <Route element={<RequireSubscription skill="LISTENING" />}>
          <Route path="/listening" element={<ListeningLibrary />} />
          <Route path="/listening/exam/:examid" element={<ListeningExamPage />} />
          <Route path="/listening/result/:submissionid" element={<ListeningResultPage />} />
        </Route>
        <Route element={<RequireSubscription skill="TRANSLATION" />}>
          <Route path="/translation" element={<TranslationLandingPage />} />
          <Route element={<TranslationPageLayout />}>
            <Route path="/translation/:parentId" element={<TranslationExerciseListPage />} />
          </Route>
          <Route path="/translation/:parentId/exercises/:exerciseId" element={<TranslationPracticePage />} />
        </Route>
      </Route>

      {/* Vocab */}
      <Route element={<RequireAuth />}>
        <Route path="/vocabulary/dashboard" element={<Suspense fallback={<div className="min-h-screen bg-[#0e1014]" role="status" aria-label="Đang tải dashboard" />}><VocabularyDashboard /></Suspense>} />
        <Route path="/vocabulary/flashcard" element={<Suspense fallback={<div className="min-h-screen bg-[#0e1014]" role="status" aria-label="Đang tải flashcard" />}><VocabularyDashboard flashcardPage /></Suspense>} />
      </Route>

      <Route path="/grammar/theory" element={<Theory />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
