import {
  Bell,
  BookOpen,
  ChevronDown,
  Crown,
  History,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentUser, logout, subscribeAuth } from '../../services/authApi'
import { useDueFolders, dueFolderLink } from '../../pages/Vocabulary/dashboard/flashcard/useDueFolders'

function useDismissibleMenu(isOpen, containerRef, triggerRef, setIsOpen) {
  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, containerRef, triggerRef, setIsOpen])
}

function AccountAvatar({ initial, isAuthenticated }) {
  if (!isAuthenticated) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#f1f6e8] bg-[#eef2d6]/90 text-[#526236] shadow-inner" aria-hidden="true">
        <User size={16} strokeWidth={2} />
      </span>
    )
  }

  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#f1f6e8] bg-[#eef2d6] text-[14px] font-bold text-[#6a8042] shadow-inner" aria-hidden="true">
      {initial}
    </span>
  )
}

function Navbar({ transparentOnTop = false }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(getCurrentUser)
  const fullName = user?.fullname?.trim() || user?.fullName?.trim() || user?.name?.trim()
  const displayName = fullName || user?.email || 'Khách'
  const avatarInitial = displayName.charAt(0).toLocaleUpperCase('vi-VN')
  const { folders: dueFolders } = useDueFolders()
  const dueWordCount = dueFolders.reduce((count, folder) => count + folder.dueWords.length, 0)
  const [isScrolled, setIsScrolled] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [guestMenuOpen, setGuestMenuOpen] = useState(false)
  const notificationsRef = useRef(null)
  const notificationButtonRef = useRef(null)
  const guestMenuRef = useRef(null)
  const guestButtonRef = useRef(null)
  const profileDialogRef = useRef(null)

  useEffect(() => subscribeAuth(() => {
    const nextUser = getCurrentUser()
    setUser(nextUser)
    if (nextUser) setGuestMenuOpen(false)
  }), [])

  useDismissibleMenu(notificationsOpen, notificationsRef, notificationButtonRef, setNotificationsOpen)
  useDismissibleMenu(guestMenuOpen, guestMenuRef, guestButtonRef, setGuestMenuOpen)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0)
    }

    // kiểm tra ngay khi component mount
    handleScroll()
    window.addEventListener('scroll', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const isTransparent = transparentOnTop && !isScrolled

  return (
    <nav
      className={`
        fixed left-0 top-0 z-[100] w-full
        pb-4 pt-[calc(1.00rem+env(safe-area-inset-top,0px))]
        transition-all duration-300 ease-in-out
        ${isTransparent
          ? 'bg-transparent'
          : 'bg-white/80 backdrop-blur-md shadow-sm'
        }
      `}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between relative">

        {/* Logo */}
        <a
          className={`
            flex items-center gap-3
            font-extrabold text-2xl
            tracking-tighter shrink-0
            transition-colors
            ${isTransparent ? 'text-white' : 'text-slate-900'}
          `}
          href="/"
        >
          <div className="relative w-[48px] h-[48px] rounded-xl overflow-hidden shadow-sm border border-slate-100">
            <img
              alt="The IELTS Dictionary Logo"
              className="h-full w-full object-cover"
              src="/assets/logo-finall.png"
            />
          </div>

          <span className="hidden sm:block">
            The IELTS{' '}
            <span
              className={
                isTransparent
                  ? 'text-white'
                  : 'text-slate-900'
              }
            >
              Dictionary
            </span>
          </span>
        </a>

        {/* Center menu */}
        <div className="hidden lg:flex gap-1.5 items-center absolute left-1/2 -translate-x-1/2">
        </div>

        {/* Right actions */}
        <div className="flex gap-2 items-center">

          {/* Notification */}
          <div className="relative" ref={notificationsRef}>
            <button
              ref={notificationButtonRef}
              type="button"
              className="relative w-10 h-10 cursor-pointer rounded-full flex items-center justify-center transition-all bg-white/30 hover:bg-white/50 text-slate-800"
              aria-label="Thông báo"
              aria-expanded={notificationsOpen}
              aria-controls="navbar-notifications"
              onClick={() => {
                setGuestMenuOpen(false)
                setNotificationsOpen((open) => !open)
              }}
            >
              <Bell size={20} aria-hidden="true" />
              {dueWordCount > 0 && <span aria-label="Có từ đến hạn ôn tập" className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" />}
            </button>

            {notificationsOpen && (
              <section
                id="navbar-notifications"
                aria-labelledby="navbar-notifications-title"
                className="fixed left-6 right-6 top-[88px] overflow-hidden rounded-2xl border border-slate-100 bg-white text-slate-900 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[465px] sm:max-w-[calc(100vw-3rem)]"
              >
                <div className="flex items-center justify-between px-6 py-4">
                  <h2 id="navbar-notifications-title" className="text-[22px] font-bold">Thông báo</h2>
                  <button type="button" aria-label="Đóng thông báo" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-slate-100" onClick={() => { setNotificationsOpen(false); notificationButtonRef.current?.focus() }}><X size={19} /></button>
                </div>
                {dueWordCount > 0 ? <Link
                  to={dueFolderLink(dueFolders[0].id)}
                  onClick={() => setNotificationsOpen(false)}
                  className="flex gap-4 bg-[#fffdec] px-6 py-5 transition-colors hover:bg-[#fff8d4]"
                >
                  <span aria-hidden="true" className="pt-0.5 text-[23px]">📚</span>
                  <div className="min-w-0">
                    <p className="text-[17px] font-bold text-[#526236]">Đến giờ ôn từ vựng</p>
                    <p className="mt-0.5 text-sm font-medium text-[#6b7e9d]">Có {dueFolders.length} bộ từ cần ôn tập — Ôn ngay →</p>
                  </div>
                </Link> : <div className="flex flex-col items-center px-5 py-8 text-center">
                  <Bell size={28} className="mb-3 text-slate-400" aria-hidden="true" />
                  <p className="text-sm font-semibold">Bạn chưa có thông báo mới</p>
                  <p className="mt-1 text-xs text-slate-500">Thông báo của bạn sẽ hiển thị tại đây.</p>
                </div>}
              </section>
            )}
          </div>

          {/* User */}
          <div
            ref={guestMenuRef}
            className="relative"
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') {
                setNotificationsOpen(false)
                setGuestMenuOpen(true)
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === 'mouse') setGuestMenuOpen(false)
            }}
            style={{
              fontFamily:
                'var(--font-nunito), var(--font-inter), sans-serif',
            }}
          >
            {user ? (
              <>
                <button
                  ref={guestButtonRef}
                  type="button"
                  aria-label={`Tài khoản ${displayName}`}
                  aria-expanded={guestMenuOpen}
                  aria-controls="navbar-account-menu"
                  onClick={(event) => {
                    setNotificationsOpen(false)
                    const mouseClick = event.detail > 0 && window.matchMedia('(hover: hover) and (pointer: fine)').matches
                    setGuestMenuOpen((open) => mouseClick ? true : !open)
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-full border px-3 py-1.5 backdrop-blur-sm transition-all duration-300 ${guestMenuOpen ? 'border-slate-100 bg-white/40' : 'border-white/50 bg-white/30 hover:border-slate-100'}`}
                >
                  <AccountAvatar initial={avatarInitial} isAuthenticated />

                  <span className="hidden min-w-0 flex-col items-start gap-1 leading-none lg:flex">
                    <span className="block max-w-36 truncate text-[14px] font-black tracking-tight text-slate-900" title={displayName}>
                      {displayName}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase opacity-60">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6a8042]" aria-hidden="true" />
                      Online
                    </span>
                  </span>
                  <ChevronDown size={16} aria-hidden="true" className={`text-[#243528]/80 transition-transform duration-200 ${guestMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {guestMenuOpen && (
                  <div className="fixed right-6 top-[88px] w-[240px] max-w-[calc(100vw-3rem)] sm:absolute sm:left-0 sm:right-auto sm:top-full sm:pt-2">
                    <section id="navbar-account-menu" aria-label="Tài khoản người dùng" className="overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 text-slate-900 shadow-xl">
                      <div className="space-y-0.5">
                        <button type="button" onClick={() => { setGuestMenuOpen(false); profileDialogRef.current?.showModal() }} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50">
                          <User size={17} className="shrink-0 text-[#526236]" aria-hidden="true" />
                          <span className="text-[14px] font-bold text-[#142238]">Thông tin người dùng</span>
                        </button>
                        <button type="button" onClick={() => { setGuestMenuOpen(false); logout(); navigate('/', { replace: true }) }} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-red-50">
                          <LogOut size={17} className="shrink-0 text-orange-500" aria-hidden="true" />
                          <span className="text-[14px] font-bold text-[#142238]">Đăng xuất</span>
                        </button>
                      </div>
                    </section>
                  </div>
                )}
              </>
            ) : (
              <>
                <button
                  ref={guestButtonRef}
                  type="button"
                  aria-label="Tài khoản khách"
                  aria-expanded={guestMenuOpen}
                  aria-controls="navbar-guest-menu"
                  onClick={(event) => {
                    setNotificationsOpen(false)
                    const mouseClick = event.detail > 0 && window.matchMedia('(hover: hover) and (pointer: fine)').matches
                    setGuestMenuOpen((open) => mouseClick ? true : !open)
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-full border px-3 py-1.5 backdrop-blur-sm transition-all duration-300 ${
                    guestMenuOpen
                      ? 'border-slate-100 bg-white/40'
                      : 'border-transparent bg-white/30 hover:border-slate-100'
                  }`}
                >
                  <AccountAvatar initial={avatarInitial} isAuthenticated={false} />

                  <span className="hidden lg:block max-w-36 truncate text-[14px] font-black tracking-tight text-slate-900">
                    Khách
                  </span>

                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`hidden lg:block text-[#243528]/80 transition-transform duration-200 ${guestMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {guestMenuOpen && (
                  <div className="fixed left-6 right-6 top-[88px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:w-[320px] sm:max-w-[calc(100vw-3rem)] sm:pt-3">
                  <section
                    id="navbar-guest-menu"
                    aria-labelledby="navbar-guest-title"
                    className="overflow-hidden rounded-3xl border border-slate-100 bg-white p-3 text-slate-900 shadow-xl"
                  >
                    <div className="rounded-2xl bg-[#fefced] px-4 py-3.5">
                      <h2 id="navbar-guest-title" className="text-[17px] font-extrabold text-[#142238]">
                        Chào mừng bạn! 👋
                      </h2>
                      <p className="mt-1 text-[13px] leading-snug font-medium text-[#5b697c]">
                        Đăng nhập để lưu kết quả và nhận lộ trình học cá nhân.
                      </p>
                    </div>

                    <div className="mt-2.5 space-y-1">
                      <Link
                        to="/login"
                        onClick={() => setGuestMenuOpen(false)}
                        className="flex items-center gap-3.5 rounded-2xl px-2.5 py-2.5 transition-colors hover:bg-amber-50/70"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white shadow-sm">
                          <LogIn size={18} className="text-orange-500" aria-hidden="true" />
                        </span>
                        <span className="text-[15px] font-bold text-[#142238]">
                          Đăng nhập tài khoản
                        </span>
                      </Link>
                      <Link
                        to="/login?mode=register"
                        onClick={() => setGuestMenuOpen(false)}
                        className="flex items-center gap-3.5 rounded-2xl px-2.5 py-2.5 transition-colors hover:bg-blue-50/70"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white shadow-sm">
                          <UserPlus size={18} className="text-blue-500" aria-hidden="true" />
                        </span>
                        <span className="text-[15px] font-bold text-[#142238]">Tạo tài khoản mới</span>
                      </Link>
                    </div>

                    <div className="mt-2 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 pb-1 text-[11px] font-bold tracking-[0.12em] text-slate-300 uppercase">
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>Thông tin bảo mật</span>
                    </div>
                  </section>
                  </div>
                )}
              </>
            )}
          </div>

          {user && <div aria-label="Sổ từ vựng và lịch sử" className="flex items-center rounded-full border border-white/50 bg-white/30 p-1 backdrop-blur-sm">
            <Link className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-[12px] font-bold text-slate-800 transition-colors hover:bg-white/50 hover:text-amber-700 lg:px-2.5" to="/vocabulary/dashboard?tab=notebook" aria-label="Sổ từ vựng" title="Sổ từ vựng">
              <BookOpen size={16} aria-hidden="true" /><span className="hidden lg:inline">Sổ từ vựng</span>
            </Link>
            <span className="mx-1 h-6 w-px shrink-0 bg-slate-500/20" aria-hidden="true" />
            <Link className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-[12px] font-bold text-slate-800 transition-colors hover:bg-white/50 hover:text-blue-700 lg:px-2.5" to="/vocabulary/dashboard?tab=history" aria-label="Lịch sử" title="Lịch sử">
              <History size={16} aria-hidden="true" /><span className="hidden lg:inline">Lịch sử</span>
            </Link>
          </div>}

          {/* Premium */}
          {user && (
            <a
              className="tid-pro-frame hidden lg:flex self-stretch shrink-0 items-center gap-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#fff7e0] via-[#fffdf4] to-[#fff7e0] px-5 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-[1px]"
              href="/premium"
              style={{
                fontFamily:
                  'var(--font-nunito), var(--font-inter), sans-serif',
              }}
              title="Nâng cấp Premium"
            >
              <Crown
                size={19}
                aria-hidden="true"
                className="relative z-10 text-amber-500 fill-amber-400 drop-shadow-[0_1px_1px_rgba(120,53,15,0.45)]"
              />

              <span className="tid-pro-text relative z-10 text-[15px] uppercase tracking-[0.1em] font-bold" >
                Premium
              </span>
            </a>
          )}

        </div>
      </div>
      <dialog ref={profileDialogRef} aria-labelledby="navbar-profile-title" onClose={() => guestButtonRef.current?.focus()} onClick={(event) => { if (event.target === event.currentTarget) profileDialogRef.current?.close() }} className="m-auto w-[calc(100%-3rem)] max-w-md rounded-3xl border border-slate-100 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-black/40">
        <div className="flex items-center justify-between gap-4">
          <h2 id="navbar-profile-title" className="text-xl font-extrabold">Thông tin người dùng</h2>
          <button type="button" aria-label="Đóng thông tin người dùng" onClick={() => profileDialogRef.current?.close()} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
        </div>
        <dl className="mt-5 space-y-4 text-sm">
          <div><dt className="text-slate-500">Họ và tên</dt><dd className="mt-1 break-words font-bold">{fullName || 'Chưa cập nhật'}</dd></div>
          <div><dt className="text-slate-500">Email</dt><dd className="mt-1 break-words font-bold">{user?.email || 'Chưa cập nhật'}</dd></div>
        </dl>
      </dialog>
    </nav>
  )
}

export default Navbar
