import { Link } from 'react-router-dom'

function CourseBanner() {
  return (
    <Link
      to="/premium"
      aria-label="Khoá học IELTSUNNY – xem các gói học"
      className="home-course group relative block overflow-hidden border-4 border-black text-[#141414] shadow-[10px_10px_0_#000] transition-transform hover:-translate-y-1"
    >
      <span className="home-soft-cloud left-[32%] top-[10%] w-[190px]" aria-hidden="true" />
      <span className="home-soft-cloud left-[6%] top-[50%] w-[260px] opacity-90" aria-hidden="true" />
      <span className="home-soft-cloud right-[3%] top-[58%] hidden w-[200px] md:block" aria-hidden="true" />

      <div className="relative z-10 grid items-center gap-6 px-6 pb-14 pt-7 md:grid-cols-[1.15fr_1fr] md:px-9">
        <div>
          <p className="flex items-center gap-3 font-mono text-[12px] font-bold uppercase tracking-[0.25em]">
            <span className="bg-[#141414] px-2 py-1 text-white">01</span> Khoá học
          </p>
          <h2 className="mt-5 text-[44px] font-black uppercase leading-[0.95] tracking-tight sm:text-[64px] lg:text-[88px]">
            Khoá học
            <br />
            IELTSUNNY<span className="text-[#ff9f1a]">*</span>
          </h2>
          <span className="mt-7 inline-flex items-stretch shadow-[5px_5px_0_#2d7fd0]">
            <span className="grid w-12 place-items-center bg-[#ff9f1a] text-2xl font-black text-black transition-transform group-hover:translate-x-1">→</span>
            <span className="bg-[#141414] px-5 py-3 text-[15px] font-extrabold text-white">Chọn khoá học</span>
          </span>
        </div>

        <p className="relative hidden max-w-[300px] justify-self-end border-[3px] border-black bg-white px-5 py-4 text-[17px] font-bold leading-snug shadow-[5px_5px_0_#000] md:block">
          Học IELTS mỗi ngày một chút, <span className="text-[#e0531c]">tiến bộ</span> thấy rõ.
        </p>
      </div>

      <div className="home-course__ground absolute inset-x-0 bottom-0 h-5" aria-hidden="true" />
    </Link>
  )
}

export default CourseBanner
