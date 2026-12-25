import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout'
import HeroMascot from '../components/sections/HeroMascot'
import LinkButton from '../components/ui/LinkButton'

export default function NotFoundPage() {
  const navigate = useNavigate()
  // key "default" nghĩa là mở thẳng đường dẫn này, chưa có trang nào để quay lại.
  const canGoBack = useLocation().key !== 'default'

  return (
    <MainLayout>
      <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-brand px-4 pb-16 pt-28 text-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: 'linear-gradient(rgb(255,255,255) 1px, transparent 1px), linear-gradient(90deg, rgb(255,255,255) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <div className="relative size-44 sm:size-56" aria-hidden="true">
          <HeroMascot compact followFaceOnly />
        </div>
        <h1 className="relative mt-8 text-balance text-4xl font-black leading-tight text-white md:text-5xl">
          Không tìm thấy trang này
        </h1>
        <p className="relative mt-3 max-w-[46ch] text-balance text-xl font-bold text-white">
          Đường dẫn có thể bị gõ sai hoặc trang đã được chuyển đi nơi khác.
        </p>
        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          <LinkButton to="/" className="px-8 py-2.5" backgroundColor="bg-[#ffc72c]" textColor="text-[#1a1a1a]">
            Về trang chủ
          </LinkButton>
          {canGoBack && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#1a1a1a] bg-white px-8 py-2.5 text-base font-bold text-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a] transition-transform hover:-translate-y-[1px]"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Quay lại
            </button>
          )}
        </div>
      </main>
    </MainLayout>
  )
}
