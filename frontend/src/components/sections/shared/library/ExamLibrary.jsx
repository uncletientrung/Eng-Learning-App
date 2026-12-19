import { useEffect, useMemo, useState } from 'react';

import MainLayout from '../../../layout/MainLayout';
import LibraryHeader from './LibraryHeader';
import QuestionTypeFilter from './QuestionTypeFilter';
import TestCard from './TestCard';
import WritingPagination from '../../writing/WritingPagination';
import Toast from '../../../ui/Toast';
import API_URL from '../../../../constant/apiConfig';
import { getAccessToken } from '../../../../services/authApi';
import { normalizeTest } from '../../../../utils/examTests';

const PAGE_SIZE = 6;

// Trang danh sách đề dùng chung cho Reading và Listening.
function ExamLibrary({ skill, skillName, partLabel, questionTypes, icon }) {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTests() {
      try {
        const response = await fetch(`${API_URL}/${skill}-tests`, {
          headers: { Authorization: `Bearer ${getAccessToken()}` },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Lỗi HTTP: ${response.status}`);
        const data = await response.json();
        if (!controller.signal.aborted) {
          // API trả cả đề đã ẩn cho admin, trang học viên thì không hiện.
          setTests((Array.isArray(data) ? data : []).filter((test) => test.isActive !== false).map((test) => normalizeTest(test, skill)));
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Lỗi tải dữ liệu:', err);
        setError(`Không thể tải danh sách bài ${skillName}.`);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchTests();
    return () => controller.abort();
  }, [skill, skillName]);

  // Lấy chủ đề từ chính các đề đã tải để không hiện chủ đề của kỹ năng khác.
  const topics = useMemo(() => {
    const counts = new Map();
    tests.forEach((test) => {
      const names = new Set(test.exercises.map((exercise) => exercise.topicName));
      names.forEach((name) => {
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
      });
    });
    return [...counts]
      .map(([name, count]) => ({ id: name, name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [tests]);

  const filteredTests = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return tests.filter((test) => {
      const { exercises } = test;
      const matchesType =
        selectedTypes.length === 0 ||
        exercises.some((exercise) =>
          exercise.questionTypes.some((type) => selectedTypes.includes(type))
        );
      const matchesTopic =
        selectedTopics.length === 0 ||
        exercises.some((exercise) => selectedTopics.includes(exercise.topicName));
      const matchesSearch =
        !keyword ||
        [test.title, ...exercises.map((exercise) => exercise.title)].some((title) =>
          (title ?? '').toLowerCase().includes(keyword)
        );
      return matchesType && matchesTopic && matchesSearch;
    });
  }, [tests, selectedTypes, selectedTopics, search]);

  const totalPages = Math.max(1, Math.ceil(filteredTests.length / PAGE_SIZE));
  const paginatedTests = filteredTests.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Đổi bộ lọc thì quay về trang 1, tránh đứng ở trang không còn bài.
  const withPageReset = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  return (
    <MainLayout>
      <section className="relative flex min-h-[101vh] w-full flex-col overflow-hidden bg-brand">
        <div
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.15]"
          style={{
            backgroundImage:
              'linear-gradient(rgb(255,255,255) 1px, transparent 1px), linear-gradient(90deg, rgb(255,255,255) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <main className="relative z-10 mx-auto mb-10 mt-32 w-[calc(100%-2rem)] max-w-[1400px] flex-grow rounded-[24px] border-4 border-[#111] bg-white px-6 pb-20 pt-8 shadow-[0_18px_50px_rgba(31,41,55,0.10)] md:w-[calc(100%-3rem)] md:px-10 lg:px-12">
          <LibraryHeader skillName={skillName} />

          <QuestionTypeFilter
            skillName={skillName}
            searchPlaceholder={`Tìm đề hoặc ${partLabel}...`}
            types={questionTypes.map((type) => ({ id: type, label: type }))}
            search={search}
            onSearchChange={withPageReset(setSearch)}
            selectedTypes={selectedTypes}
            onTypesChange={withPageReset(setSelectedTypes)}
            topics={topics}
            selectedTopics={selectedTopics}
            onTopicsChange={withPageReset(setSelectedTopics)}
            resultCount={loading || error ? null : filteredTests.length}
          />

          {loading ? (
            <p role="status" className="py-6 text-slate-500">Đang tải dữ liệu...</p>
          ) : error ? (
            <p role="alert" className="py-6 text-red-600">
              <Toast message={error} type="error" />
              {error}
            </p>
          ) : filteredTests.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-500">Không tìm thấy bài {skillName} nào.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6">
                {paginatedTests.map((test) => (
                  <TestCard
                    key={test.id}
                    skill={skill}
                    partLabel={partLabel}
                    icon={icon}
                    testId={test.id}
                    title={test.title}
                    imageUrl={test.imageUrl}
                    level={test.level}
                    exercises={test.exercises}
                  />
                ))}
              </div>

              <WritingPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                variant="green"
              />
            </>
          )}
        </main>
      </section>
    </MainLayout>
  );
}

export default ExamLibrary;
