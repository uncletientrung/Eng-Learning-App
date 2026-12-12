import Toast from "../ui/Toast";
import SkillCard from './SkillCard'
import { skills } from '../../data/skills'
import { useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Crown, X } from 'lucide-react'
import { getAuthenticatedToken, subscribeAuth } from '../../services/authApi'
import { getMyPaymentOverview } from '../../services/paymentApi'
import './HeroClouds.css'

function UpgradeDialog({ skill, onClose, onUpgrade }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      aria-labelledby="skill-upgrade-title"
      aria-describedby="skill-upgrade-description"
      className="fixed inset-0 m-auto w-[min(100%-32px,440px)] rounded-[26px] border-7 border-black bg-white p-6 text-center text-[#171717] shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop:bg-black/55 backdrop:backdrop-blur-sm sm:p-8"
    >
      <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Đóng" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-[#f5f2ec] text-[#222] transition-colors hover:bg-[#eae5dc]">
        <X size={22} />
      </button>
      <div
        className="tid-pro-frame mx-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#fff7e0] via-[#fffdf4] to-[#fff7e0] px-5 py-2 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-[1px]"
        style={{ fontFamily: 'var(--font-nunito), var(--font-inter), sans-serif' }}
      >
        <Crown
          size={19}
          aria-hidden="true"
          className="relative z-10 text-amber-500 fill-amber-400 drop-shadow-[0_1px_1px_rgba(120,53,15,0.45)]"
        />
        <span className="tid-pro-text relative z-10 text-[15px] uppercase tracking-[0.1em] font-bold">
          Premium
        </span>
      </div>
      <h2 id="skill-upgrade-title" className="mt-5 font-baloo text-2xl font-extrabold">Mở khóa {skill.title}</h2>
      <p id="skill-upgrade-description" className="mt-3 text-sm font-semibold leading-relaxed text-[#6b665e]">
        Gói hiện tại chưa bao gồm kỹ năng này hoặc đã hết hạn. Chọn gói Premium phù hợp để tiếp tục học.
      </p>
      <button
        type="button"
        onClick={onUpgrade}
        className="tid-pro-frame mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#fff7e0] via-[#fffdf4] to-[#fff7e0] px-5 py-3 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-[1px]"
        style={{ fontFamily: 'var(--font-nunito), var(--font-inter), sans-serif' }}
      >
        <Crown
          size={19}
          aria-hidden="true"
          className="relative z-10 text-amber-500 fill-amber-400 drop-shadow-[0_1px_1px_rgba(120,53,15,0.45)]"
        />
        <span className="tid-pro-text relative z-10 text-[15px] uppercase tracking-[0.1em] font-bold">
          Nâng cấp Premium
        </span>
      </button>
    </dialog>
    // <dialog
    //   ref={dialogRef}
    //   onClose={(event) => {
    //     if (!event.currentTarget.open) onClose()
    //   }}
    //   onClick={(event) => {
    //     if (event.target === event.currentTarget) event.currentTarget.close()
    //   }}
    //   aria-labelledby="skill-upgrade-title"
    //   aria-describedby="skill-upgrade-description"
    //   className="fixed inset-0 m-auto w-[min(100%-32px,440px)] rounded-[16px] border-4 border-black bg-white p-6 text-center text-[#111] shadow-[8px_8px_0_#000] backdrop:bg-black/60 sm:p-8"
    // >
    //   <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Đóng" className="absolute right-4 top-4 rounded-full p-1 hover:bg-slate-100">
    //     <X size={22} />
    //   </button>
    //   <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-xl border-[3px] border-black bg-[#ffc83d]">
    //     <Crown size={30} aria-hidden="true" />
    //   </div>
    //   <h2 id="skill-upgrade-title" className="text-2xl font-black">Mở khóa {skill.title}</h2>
    //   <p id="skill-upgrade-description" className="mt-3 text-sm font-semibold leading-relaxed text-slate-600">
    //     Gói hiện tại chưa bao gồm kỹ năng này hoặc đã hết hạn. Chọn gói Premium phù hợp để tiếp tục học.
    //   </p>
    //   <button type="button" onClick={onUpgrade} className="mt-6 w-full rounded-lg border-[3px] border-black bg-[#ffc83d] px-5 py-3 font-black shadow-[3px_3px_0_#000] transition-transform hover:-translate-y-0.5">
    //     Xem các gói Premium
    //   </button>
    // </dialog>
  )
}

function SkillCards({ onOpenReadingModal, onMascotSmile }) {
  const navigate = useNavigate()
  const token = useSyncExternalStore(subscribeAuth, getAuthenticatedToken, () => null)
  const [attempt, setAttempt] = useState(0)
  const [access, setAccess] = useState(null)
  const [upgradeSkill, setUpgradeSkill] = useState(null)

  useEffect(() => {
    if (!token) return undefined

    const controller = new AbortController()
    getMyPaymentOverview({ signal: controller.signal })
      .then((overview) => {
        setAccess({ token, attempt, status: 'ready', overview })
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setAccess({ token, attempt, status: 'error', message: error.message })
        }
      })
    return () => controller.abort()
  }, [token, attempt])

  const currentAccess = access?.token === token && access?.attempt === attempt ? access : null
  const isLocked = (skill) => Boolean(skill.premiumSkill && (
    !token || (currentAccess?.status === 'ready' &&
      !currentAccess.overview.isAdmin && !currentAccess.overview.allowedSkills?.includes(skill.premiumSkill))
  ))

  const handleSkillClick = (skill) => {
    if (!token) {
      navigate('/login', { state: { from: skill.path } })
      return
    }

    if (isLocked(skill)) {
      setUpgradeSkill(skill)
      return
    }

    if (skill.premiumSkill && token && currentAccess?.status !== 'ready') return

    if (skill.action === 'open-reading-modal') {
      onOpenReadingModal()
      return
    }

    if (skill.action === 'navigate') {
      navigate(skill.path)
    }
  }
  return (
    <section className="home-sky relative z-30 w-full overflow-hidden py-10">
      <div className="home-sky__clouds" aria-hidden="true">
        <span className="home-sky__cloud home-sky__cloud--one" />
        <span className="home-sky__cloud home-sky__cloud--two" />
        <span className="home-sky__cloud home-sky__cloud--three" />
        <span className="home-sky__cloud home-sky__cloud--four" />
        {[1, 2].map((bird) => (
          <span key={bird} className={`home-sky__bird home-sky__bird--${bird}`}>
            <svg viewBox="0 0 40 16" focusable="false">
              <path d="M1 3C8 3 14 5 20 11C26 5 32 3 39 3C32 7 26 9 20 15C14 9 8 7 1 3Z" />
            </svg>
          </span>
        ))}
      </div>
      <div className="relative z-10 mx-auto max-w-[1300px] px-4 md:px-8">
        {token && !currentAccess && (
          <p role="status" className="mb-4 text-center text-sm font-bold text-white">Đang kiểm tra gói học...</p>
        )}
        {token && currentAccess?.status === 'error' && (
          <div role="alert" className="mb-4 text-center text-sm font-bold text-white"><Toast message={currentAccess.message} type="error" />
            Không thể kiểm tra gói học: {currentAccess.message}{' '}
            <button type="button" onClick={() => setAttempt((value) => value + 1)} className="underline">Thử lại</button>
          </div>
        )}
        <div className=" grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6 lg:gap-5">
          {skills.map((skill) => (
            <SkillCard
              key={skill.title}
              skill={skill}
              locked={Boolean(token && isLocked(skill))}
              EventOnClick={handleSkillClick}
              onMouseEnter={() => onMascotSmile(true)}
              onMouseLeave={() => onMascotSmile(false)}
            />
          ))}
        </div>
        {upgradeSkill && (
          <UpgradeDialog
            skill={upgradeSkill}
            onClose={() => setUpgradeSkill(null)}
            onUpgrade={() => {
              setUpgradeSkill(null)
              if (token) navigate('/premium')
              else navigate('/login', { state: { from: '/premium' } })
            }}
          />
        )}
      </div>
    </section>
  )
}

export default SkillCards