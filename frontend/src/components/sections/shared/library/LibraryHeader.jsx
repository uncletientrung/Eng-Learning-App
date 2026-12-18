import { ArrowLeft } from 'lucide-react';
import LinkButton from '../../../ui/LinkButton';

function LibraryHeader({ skillName = 'Reading', description }) {
  return (
    <header className="mb-2">
      <LinkButton
        to="/"
        backgroundColor="bg-white"
        textColor="text-black"
        className="px-10 py-2"
      >
        <ArrowLeft size={16} />
        Trở về
      </LinkButton>

      <h1
        className="mb-2 mt-5 text-4xl font-black leading-tight tracking-tight text-[#1e3006] md:text-5xl"
        style={{ fontFamily: '"Segoe UI Black", "Segoe UI", sans-serif' }}
      >
        IELTS <span className="text-brand-dark">{skillName}</span>
      </h1>
      <p
        className="mt-2 text-lg font-medium text-slate-500"
        style={{ fontFamily: '"Segoe UI Semibold", "Segoe UI", sans-serif' }}
      >
        {description ?? `Luyện tập kỹ năng ${skillName} thông qua các bộ đề bám sát thực tế.`}
      </p>
    </header>
  );
}

export default LibraryHeader;
