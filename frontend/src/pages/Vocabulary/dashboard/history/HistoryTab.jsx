import Toast from "../../../../components/ui/Toast";
import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, CalendarDays, ChevronDown, Headphones, LoaderCircle, Mic, PenLine, RotateCcw, Timer, X } from 'lucide-react';
import API_URL from '../../../../constant/apiConfig';
import { getAccessToken, logout } from '../../../../services/authApi';
import './history.css';

const PAGE_SIZE = 10;
const speakingParts = { INTRODUCTION_INTERVIEW: 'p1', TOPIC: 'p2', TOPIC_DISCUSS: 'p3' };

const skills = {
  reading: { label: 'Reading', icon: BookOpenCheck, color: '#38a774' },
  writing: { label: 'Writing', icon: PenLine, color: '#df526e' },
  listening: { label: 'Listening', icon: Headphones, color: '#ee9700' },
  speaking: { label: 'Speaking', icon: Mic, color: '#637aff' },
};
const typeNames = {
  'True-False': 'True/False/Not Given', 'Yes-No': 'Yes/No/Not Given',
  'Multiple-Choice': 'Multiple Choice', 'Fill-in-Blank': 'Điền vào chỗ trống',
};
const typeLabel = (type) => typeNames[type] || type || 'Chưa phân loại';
const percent = (correct, total) => total > 0 ? Math.round(correct / total * 100) : 0;
const readingReviewUrl = (attempt, questionId) =>
  `/reading/exam/${attempt.exerciseId}?mode=review&attemptId=${attempt.attemptId}${questionId ? `&question=${questionId}` : ''}`;
const isObjective = (skill) => skill === 'reading' || skill === 'listening';
const dateLabel = (date) => new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
}).format(new Date(date));
const duration = (attempt) => {
  const seconds = Math.max(0, Math.floor((Date.parse(attempt.completedAt) - Date.parse(attempt.startedAt)) / 1000)) || 0;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
const plainText = (text) => new DOMParser().parseFromString(text || '', 'text/html').body.textContent || '';

function parseAnswer(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
}

function hasAnswer(value) {
  const answer = parseAnswer(value);
  if (Array.isArray(answer)) return answer.some(hasAnswer);
  return answer != null && String(answer).trim() !== '';
}

const status = (question) => !hasAnswer(question.userAnswer) ? 'skipped' : question.isCorrect ? 'correct' : 'wrong';
const statusLabel = { correct: 'Đúng', wrong: 'Sai', skipped: 'Bỏ qua' };
const answerLabel = (value) => {
  if (!hasAnswer(value)) return 'Bỏ qua';
  const answer = parseAnswer(value);
  return Array.isArray(answer) ? answer.map((item) => item || '—').join(' · ') : String(answer);
};

function useHistoryRequest(path) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${API_URL}/me/attempt-history${path}`, {
          headers: { Authorization: `Bearer ${getAccessToken()}` }, signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (response.status === 401) {
          logout();
          throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
        if (!response.ok) throw new Error(data?.message || 'Không thể tải lịch sử làm bài. Vui lòng thử lại.');
        if (!controller.signal.aborted) setState({ data, loading: false, error: '' });
      } catch (error) {
        if (!controller.signal.aborted) setState({ data: null, loading: false, error: error.message });
      }
    }
    load();
    return () => controller.abort();
  }, [path, version]);
  return { ...state, retry: () => { setState({ data: null, loading: true, error: '' }); setVersion((v) => v + 1); } };
}

function groupQuestions(questions, byExercise = false) {
  const groups = new Map();
  for (const question of questions || []) {
    const key = `${byExercise ? question.exerciseId : ''}:${question.type}`;
    if (!groups.has(key)) groups.set(key, { key, type: question.type, questions: [], correct: 0 });
    const group = groups.get(key);
    group.questions.push(question);
    if (status(question) === 'correct') group.correct++;
  }
  return [...groups.values()];
}

function summarize(attempts, skill, days) {
  const cutoff = days ? Date.now() - days * 86_400_000 : -Infinity;
  const rows = new Map();
  let included = 0, blank = 0, missing = 0;
  for (const attempt of attempts) {
    if (attempt.skill !== skill || Date.parse(attempt.completedAt) < cutoff) continue;
    const questions = attempt.questions || [];
    if (!questions.length || questions.length !== attempt.totalQuestions) { missing++; continue; }
    if (!questions.some((q) => hasAnswer(q.userAnswer))) { blank++; continue; }
    included++;
    for (const q of questions) {
      if (!rows.has(q.type)) rows.set(q.type, { type: q.type, total: 0, correct: 0, wrong: 0, skipped: 0, mistakes: [] });
      const row = rows.get(q.type);
      row.total++;
      row[status(q)]++;
      if (status(q) === 'wrong') row.mistakes.push({ attempt, question: q });
    }
  }
  return { rows: [...rows.values()], included, blank, missing,
    total: [...rows.values()].reduce((sum, row) => sum + row.total, 0) };
}

function SkillIcon({ skill, badge = false }) {
  const Icon = skills[skill].icon;
  return <span className={badge ? 'h-badge' : 'h-skill-icon'}><Icon size={badge ? 28 : 22} aria-hidden="true" /></span>;
}

function TypeChips({ questions }) {
  return <div className="h-chips">{groupQuestions(questions).map((group) =>
    <span key={group.key}>{typeLabel(group.type)} <b>{group.correct}/{group.questions.length}</b></span>
  )}</div>;
}

function RequestStatus({ request }) {
  if (request.loading) return <p className="h-loading" role="status"><LoaderCircle size={22} />Đang tải lịch sử...</p>;
  return <div className="h-error" role="alert"><Toast message={request.error} type="error" /><p>{request.error}</p><button type="button" onClick={request.retry}><RotateCcw size={16} />Thử lại</button></div>;
}

function StatsPanel({ attempts, skill, onOpen }) {
  const [days, setDays] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const stats = summarize(attempts, skill, days);
  return <section className="h-stats h-surface" style={{ '--skill': skills[skill].color }} aria-label={`Thống kê ${skills[skill].label}`}>
    <div className="h-stats-heading">
      <div className="h-stats-title"><SkillIcon skill={skill} /><div><h2>Tỉ lệ đúng theo dạng câu hỏi <span>· {skills[skill].label}</span></h2><p>{stats.included} lượt nộp · {stats.total} câu</p></div></div>
      <div className="h-period" aria-label="Khoảng thống kê">{[30, 90, 0].map((value) =>
        <button type="button" key={value} aria-pressed={days === value} className={days === value ? 'is-active' : ''} onClick={() => setDays(value)}>{value ? `${value} ngày` : 'Tất cả'}</button>
      )}</div>
    </div>
    {stats.rows.length > 0 ? <div className="h-table-scroll"><table className="h-table">
      <thead><tr><th>Dạng câu hỏi</th><th>Số câu</th><th>Đúng</th><th>Sai</th><th>Bỏ qua</th><th>Tỉ lệ đúng</th><th aria-label="Luyện tập" /></tr></thead>
      <tbody>{stats.rows.map((row) => <Fragment key={row.type}>
        <tr><th scope="row">{typeLabel(row.type)}</th><td>{row.total}</td><td className="h-correct">{row.correct}</td><td className="h-wrong">{row.wrong}</td><td className="h-muted">{row.skipped}</td>
          <td className="h-accuracy">{row.total < 5 ? <em>Ít dữ liệu</em> : <div><progress value={row.correct} max={row.total} aria-label={`Tỉ lệ đúng ${typeLabel(row.type)}`} /><b>{percent(row.correct, row.total)}%</b></div>}</td>
          <td className="h-table-actions"><Link to={`/${skill}`}>Luyện tập thêm <ArrowRight size={15} /></Link>{row.mistakes.length > 0 && <button type="button" aria-expanded={expanded === row.type} onClick={() => setExpanded(expanded === row.type ? null : row.type)}>Ôn câu sai ({row.mistakes.length}) <ChevronDown size={13} /></button>}</td>
        </tr>
        {expanded === row.type && <tr><td colSpan={7}><div className="h-mistakes">{row.mistakes.map(({ attempt, question }) =>
          <button type="button" key={`${attempt.attemptId}:${question.questionId}`} onClick={() => onOpen(attempt, question.questionId)}>Câu {question.number} · {attempt.title}<ArrowRight size={14} /></button>
        )}</div></td></tr>}
      </Fragment>)}</tbody>
    </table></div> : <div className="h-stats-empty"><p>{stats.missing ? 'Các lượt làm trong khoảng này chưa có đủ dữ liệu câu trả lời chi tiết.' : `Chưa có bài ${skills[skill].label} đủ dữ liệu trong khoảng này.`}</p><Link to={`/${skill}`}>Làm một bài {skills[skill].label} <ArrowRight size={16} /></Link></div>}
    {stats.blank > 0 && <p className="h-footnote">* {stats.blank} lượt nộp để trống toàn bộ nên không tính vào bảng.</p>}
    {stats.missing > 0 && <p className="h-footnote">* {stats.missing} lượt thiếu dữ liệu câu trả lời, chỉ hiển thị điểm tổng và không tính vào bảng.</p>}
  </section>;
}

function AttemptCard({ attempt, showTypes, onOpen }) {
  const objective = isObjective(attempt.skill);
  const rate = objective ? percent(attempt.correctAnswers, attempt.totalQuestions) : percent(attempt.band, 9);
  return <button type="button" className="h-card h-surface" style={{ '--skill': skills[attempt.skill].color }} onClick={() => onOpen(attempt)} aria-label={`Xem lượt làm ${skills[attempt.skill].label}: ${attempt.title}`}>
    <SkillIcon skill={attempt.skill} badge />
    <div className="h-card-content"><h2 title={attempt.title}>{attempt.title}</h2><div className="h-meta"><span className="h-tag">{skills[attempt.skill].label}</span><span><CalendarDays size={16} />{dateLabel(attempt.completedAt)}</span>{objective && <span><Timer size={16} />{duration(attempt)} phút</span>}</div>{showTypes && <TypeChips questions={attempt.questions} />}</div>
    <div className="h-score"><strong>{objective ? `${attempt.correctAnswers}/${attempt.totalQuestions}` : attempt.band ?? '—'}</strong><span>{objective ? `${rate}%` : attempt.band == null ? 'Chưa có điểm' : 'Band'}</span></div>
    <div className="h-ring" style={{ '--progress': `${Math.min(100, Math.max(0, rate))}%` }} aria-hidden="true" />
  </button>;
}

const feedbackLabels = {
  overallScore: 'Band tổng', overallFeedback: 'Nhận xét chung', criteria: 'Theo tiêu chí',
  criterionCode: 'Tiêu chí', score: 'Điểm', feedback: 'Nhận xét', strengths: 'Điểm mạnh',
  weaknesses: 'Điểm cần cải thiện', suggestions: 'Gợi ý', issues: 'Lỗi cần sửa',
  originalText: 'Câu gốc', correction: 'Gợi ý sửa', explanation: 'Giải thích',
  improvedVersion: 'Bài viết gợi ý', category: 'Loại lỗi', answerFeedback: 'Nhận xét từng câu',
  questionId: 'Câu hỏi', demo: 'Nhận xét',
};

function FeedbackValue({ value }) {
  if (value == null || value === '') return null;
  if (Array.isArray(value)) return <div className="h-feedback-list">{value.map((item, index) => <FeedbackValue key={index} value={item} />)}</div>;
  if (typeof value === 'object') return <dl>{Object.entries(value).filter(([key]) => !['attemptId', 'AttemptId'].includes(key)).map(([key, item]) => {
    const normalized = key.charAt(0).toLowerCase() + key.slice(1);
    return <div key={key}><dt>{feedbackLabels[normalized] || key.replace(/([a-z])([A-Z])/g, '$1 $2')}</dt><dd><FeedbackValue value={item} /></dd></div>;
  })}</dl>;
  return <p>{String(value)}</p>;
}

function feedbackSummary(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const entries = Object.entries(value).filter(([key]) => !['criteria', 'improvedversion', 'answerfeedback'].includes(key.toLowerCase()));
  return entries.length ? Object.fromEntries(entries) : value;
}

function AttemptDialog({ attempt, questionId, dark, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const returnState = { returnTo: location.pathname + location.search };
  const isReading = attempt.skill === 'reading';
  const dialogRef = useRef(null);
  const request = useHistoryRequest(`/${attempt.skill}/${attempt.attemptId}`);
  const [review, setReview] = useState(Boolean(questionId));
  const detail = request.data;
  const feedback = parseAnswer(detail?.feedback);
  const objective = isObjective(attempt.skill);
  const speakingPart = speakingParts[detail?.exerciseType || attempt.exerciseType];
  const reviewUrl = attempt.skill === 'writing'
    ? `/writing/${attempt.exerciseId}?attemptId=${attempt.attemptId}`
    : attempt.skill === 'speaking' && speakingPart
      ? `/speaking/${speakingPart}/${attempt.exerciseId}?attemptId=${attempt.attemptId}&history=1`
      : null;
  const groups = groupQuestions(detail?.questions);
  const openQuestion = (id) => {
    if (isReading) {
      navigate(readingReviewUrl(attempt, id), { state: returnState });
      return;
    }
    setReview(true);
    requestAnimationFrame(() => document.getElementById(`history-question-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  };
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = overflow; previousFocus?.focus(); };
  }, []);
  useEffect(() => {
    if (detail && questionId) document.getElementById(`history-question-${questionId}`)?.scrollIntoView({ block: 'center' });
  }, [detail, questionId]);
  return createPortal(<dialog ref={dialogRef} className={`h-dialog ${dark ? 'is-dark' : ''}`} style={{ '--skill': skills[attempt.skill].color }} aria-labelledby="history-dialog-title" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="h-dialog-inner"><header className="h-dialog-header"><div className="h-dialog-kind"><SkillIcon skill={attempt.skill} badge /><span>{skills[attempt.skill].label}</span></div><button type="button" className="h-close" onClick={onClose} aria-label="Đóng chi tiết" autoFocus><X size={20} /></button><h2 id="history-dialog-title">{attempt.title}</h2><p>{dateLabel(attempt.completedAt)}</p></header>
      <div className="h-dialog-body"><div className="h-metrics">{objective ? <><div><strong className="h-colored">{attempt.correctAnswers}/{attempt.totalQuestions}</strong><span>Câu đúng</span></div><div><strong>{percent(attempt.correctAnswers, attempt.totalQuestions)}%</strong><span>Tỉ lệ đúng</span></div><div><strong>{duration(attempt)}</strong><span>Phút làm bài</span></div></> : <div><strong className="h-colored">{attempt.band ?? '—'}</strong><span>{attempt.band == null ? 'Chưa có điểm' : 'Estimated band'}</span></div>}</div>
        {(request.loading || request.error) && <RequestStatus request={request} />}
        {detail && <>
          {objective ? detail.questions.length === 0 ? <p className="h-note">Lượt làm này chỉ có điểm tổng. Chưa có câu trả lời chi tiết để xác định câu đúng, sai hoặc bỏ qua.</p> : <>
            <h3 className="h-section-label">Theo dạng câu hỏi</h3>
            {detail.questions.length !== detail.totalQuestions && <p className="h-note">Chỉ có dữ liệu chi tiết cho {detail.questions.length}/{detail.totalQuestions} câu.</p>}
            <div className="h-question-groups">{groups.map((group) => <section key={group.key}><h4>{typeLabel(group.type)}<b>{group.correct}/{group.questions.length}</b></h4><div className="h-question-grid">{group.questions.map((q) => <button type="button" key={q.questionId} className={`h-question ${status(q)}`} title={`Câu ${q.number}: ${statusLabel[status(q)]}`} onClick={() => openQuestion(q.questionId)}>{q.number}</button>)}</div></section>)}</div>
            <div className="h-legend">{Object.entries(statusLabel).map(([key, label]) => <span className={key} key={key}>{label}</span>)}</div>
          </> : null}
          {reviewUrl && <Link className="h-primary" to={reviewUrl} state={returnState}><BookOpenCheck size={18} />Xem kết quả bài làm<ArrowRight size={16} /></Link>}
          <div className="h-actions">
          {isReading && detail.questions.length > 0 && <Link className="h-primary" to={readingReviewUrl(attempt)} state={returnState}><BookOpenCheck size={18} />Xem bài giải chi tiết<ArrowRight size={16} /></Link>}
          {objective && !isReading && detail.questions.length > 0 && <button type="button" className="h-primary" aria-expanded={review} onClick={() => setReview(!review)}><BookOpenCheck size={18} />{review ? 'Thu gọn chi tiết' : 'Xem bài giải chi tiết'}<ChevronDown size={16} /></button>}
          <Link className="h-secondary" to={`/${attempt.skill}`}>Luyện thêm bài khác <ArrowRight size={16} /></Link>
          </div>
          {!objective && detail.prompt && <details className="h-prompt"><summary>Đề bài <ChevronDown size={16} /></summary><p>{plainText(detail.prompt)}</p></details>}
          {!objective && detail.response != null && <section><h3 className="h-section-label">Bài làm của bạn</h3><div className="h-response">{detail.response || 'Bài làm để trống.'}</div></section>}
          {!objective && <section><h3 className="h-section-label">Nhận xét của AI</h3>{detail.feedback ? <div className="h-feedback"><FeedbackValue value={review ? feedback : feedbackSummary(feedback)} /></div> : <p className="h-muted">Chưa có nhận xét được lưu cho lượt làm này.</p>}</section>}
          {review && objective && <section className="h-solutions" aria-label="Chi tiết kết quả">
            {detail.questions.map((q) => <article id={`history-question-${q.questionId}`} key={q.questionId} className={`h-solution ${status(q)}`}><h4>Câu {q.number} · {typeLabel(q.type)}<span>{statusLabel[status(q)]}</span></h4><p>{plainText(q.text)}</p><p><b>Bạn trả lời:</b> {answerLabel(q.userAnswer)}</p>{q.correctAnswers.length > 0 && <p><b>Đáp án:</b> {q.correctAnswers.join(' · ')}</p>}{q.explanation && <p><b>Giải thích:</b> {plainText(q.explanation)}</p>}</article>)}
          </section>}
        </>}
      </div></div>
  </dialog>, document.body);
}

export default function HistoryTab({ dark }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const skill = Object.hasOwn(skills, params.get('skill')) ? params.get('skill') : 'all';
  const request = useHistoryRequest('');
  const [selected, setSelected] = useState(null);
  const listRef = useRef(null);
  const attempts = request.data || [];
  const filtered = attempts.filter((attempt) => skill === 'all' || attempt.skill === skill);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const requestedPage = Number(params.get('page') || 1);
  const page = Number.isSafeInteger(requestedPage) ? Math.min(totalPages, Math.max(1, requestedPage)) : 1;
  const start = (page - 1) * PAGE_SIZE;
  const visibleAttempts = filtered.slice(start, start + PAGE_SIZE);
  const firstPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, index) => firstPage + index);
  const changePage = (target) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (target === 1) next.delete('page'); else next.set('page', target);
      return next;
    });
    listRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const onOpen = (attempt, questionId = null) => {
    if (questionId && attempt.skill === 'reading') {
      navigate(readingReviewUrl(attempt, questionId), { state: { returnTo: location.pathname + location.search } });
      return;
    }
    setSelected({ attempt, questionId });
  };
  return <div className="history-page">
    <header className="h-hero"><div className="h-decoration" aria-hidden="true" /><h1>Lịch sử làm đề.</h1><p>Toàn bộ bài làm của bạn theo từng kỹ năng</p>
      <div className="h-filters" aria-label="Lọc theo kỹ năng">{[['all', { label: 'Tất cả', color: '#191c22' }], ...Object.entries(skills)].map(([key, item]) => <button type="button" key={key} style={{ '--skill': item.color }} className={skill === key ? 'is-active' : ''} aria-pressed={skill === key} onClick={() => setParams((previous) => { const next = new URLSearchParams(previous); next.delete('page'); if (key === 'all') next.delete('skill'); else next.set('skill', key); return next; })}>{key !== 'all' && <SkillIcon skill={key} />}<span>{item.label}</span>{key !== 'all' && <b>{request.loading || request.error ? '—' : attempts.filter((a) => a.skill === key).length}</b>}</button>)}</div>
      {skill === 'all' && <p className="h-hero-hint">Chọn Reading hoặc Listening để xem tỉ lệ đúng theo từng dạng câu hỏi.</p>}
    </header>
    {request.loading || request.error ? <div className="h-empty h-surface"><RequestStatus request={request} /></div> : <>
      {isObjective(skill) && <StatsPanel key={skill} attempts={attempts} skill={skill} onOpen={onOpen} />}
      {filtered.length ? <>
        <div ref={listRef} className="h-list">{visibleAttempts.map((attempt) => <AttemptCard key={`${attempt.skill}:${attempt.attemptId}`} attempt={attempt} showTypes={isObjective(skill)} onOpen={onOpen} />)}</div>
        <nav className="h-pagination h-surface" aria-label="Phân trang lịch sử làm bài">
          <p role="status">{start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} / {filtered.length} lượt làm</p>
          <div className="h-page-buttons">
            <button type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Trước</button>
            {pageNumbers.map((number) => <button type="button" key={number} aria-label={`Trang ${number}`} aria-current={page === number ? 'page' : undefined} onClick={() => changePage(number)}>{number}</button>)}
            <span className="h-page-count">/ {totalPages}</span>
            <button type="button" disabled={page === totalPages} onClick={() => changePage(page + 1)}>Sau</button>
          </div>
        </nav>
      </> : <div className="h-empty h-surface"><BookOpenCheck size={55} aria-hidden="true" /><h2>Chưa có lịch sử làm bài</h2><p>Hoàn thành một bài thi để lưu kết quả tại đây</p><Link to={skill === 'all' ? '/reading' : `/${skill}`}>Bắt đầu luyện tập <ArrowRight size={16} /></Link></div>}
    </>}
    {selected && <AttemptDialog key={`${selected.attempt.skill}:${selected.attempt.attemptId}`} {...selected} dark={dark} onClose={() => setSelected(null)} />}
  </div>;
}
