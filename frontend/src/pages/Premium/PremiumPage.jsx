import Toast from "../../components/ui/Toast";
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Copy, LoaderCircle, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { usePaymentSimulation } from './usePaymentSimulation'
import LinkButton from '../../components/ui/LinkButton'
import { getAuthenticatedToken, getCurrentUser } from '../../services/authApi'
import { createPaymentOrder, getMyPaymentOverview, getPaymentPlans } from '../../services/paymentApi'

const skillLabels = {
  SPEAKING: 'Speaking',
  WRITING: 'Writing',
  TRANSLATION: 'Translation',
  READING: 'Reading',
  LISTENING: 'Listening',
}

function FeatureList({ features, checkColor }) {
  return (
    <ul className="space-y-3">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-2.5 text-[14px] leading-6 text-[#242424]">
          <span
            className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#111] text-[#111]"
            style={{ backgroundColor: checkColor }}
            aria-hidden="true"
          >
            <Check size={12} strokeWidth={3} className="text-white"/>
          </span>
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  )
}

function PaymentDetail({ label, value, onCopy, copied }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#e9e5dd] py-2 last:border-b-0">
      <span className="text-[13px] font-semibold text-[#6b665e]">{label}</span>
      <div className="flex items-center gap-2 text-right">
        <span className="select-all text-[14px] font-extrabold text-[#171717]">{value}</span>
        <button
          type="button"
          onClick={() => onCopy(label, value)}
          className="rounded-md p-1 text-sky-600 transition-colors hover:bg-sky-50"
          aria-label={`Sao chép ${label.toLowerCase()}`}
          title={copied ? 'Đã sao chép' : `Sao chép ${label.toLowerCase()}`}
        >
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}

function formatAmount(value) {
  return `${new Intl.NumberFormat('vi-VN').format(value)}đ`
}

function formatDateTime(value) {
  if (!value) return 'Chưa ghi nhận'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Chưa ghi nhận'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

const tableStyle = 'w-full border-collapse text-left text-xs [&_th]:whitespace-nowrap [&_th]:bg-[#f1f3f7] [&_th]:px-3 [&_th]:py-2 [&_th]:font-black [&_td]:border-t [&_td]:border-[#e4e7ed] [&_td]:px-3 [&_td]:py-2.5'

const statusStyles = {
  PENDING: 'bg-amber-50 text-amber-700',
  PAID: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-red-50 text-red-700',
}

function paymentStatusLabel(status) {
  if (status === 'PAID') return 'Đã thanh toán'
  if (status === 'REJECTED') return 'Từ chối'
  return 'Chờ xác nhận'
}

function PaymentDialog({ plan, order, loading, error, onRetry, onClose }) {
  const dialogRef = useRef(null)
  const [copiedLabel, setCopiedLabel] = useState('')
  const [copyError, setCopyError] = useState('')
  const [now, setNow] = useState(0)
  const orderId = order?.id
  const isPending = order?.status === 'PENDING'
  const expiresAt = isPending && order?.expiresAtUtc ? new Date(order.expiresAtUtc).getTime() : null
  const remainingSeconds = !isPending || expiresAt === null || now === 0
    ? null
    : Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const isExpired = order?.status === 'EXPIRED' || (isPending && remainingSeconds === 0)
  const simulation = usePaymentSimulation(order)
  const isSimulated = simulation.status === 'on'

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    if (!orderId || !isPending) return undefined

    const updateClock = () => setNow(Date.now())
    const startTimer = window.setTimeout(updateClock, 0)
    const timer = window.setInterval(updateClock, 1000)
    return () => {
      window.clearTimeout(startTimer)
      window.clearInterval(timer)
    }
  }, [orderId, isPending])

  const copyValue = async (label, value) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API is unavailable')
      }
      await navigator.clipboard.writeText(value.trim())
      setCopiedLabel(label)
      setCopyError('')
    } catch (error) {
      console.error('Unable to copy payment detail:', error)
      setCopiedLabel('')
      setCopyError('Không thể sao chép tự động. Bạn có thể bôi đen thông tin để sao chép thủ công.')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      aria-labelledby="payment-dialog-title"
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(100%-24px,800px)] overflow-y-auto rounded-[26px] border-0 bg-white p-0 text-[#171717] shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop:bg-black/55 backdrop:backdrop-blur-sm"
    >
      <div className="relative px-4 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-6">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-[#f5f2ec] text-[#222] transition-colors hover:bg-[#eae5dc]"
          aria-label="Đóng hướng dẫn thanh toán"
        >
          <X size={20} aria-hidden="true" />
        </button>

        <p className="font-baloo text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#777166]">
          Thanh toán
        </p>
        <h2 id="payment-dialog-title" className="mt-1 pr-10 font-baloo text-[21px] font-extrabold leading-tight sm:text-[23px]">
          {order?.planName || plan.name} · {formatAmount(order?.amount ?? plan.amount)}
        </h2>
        <p className="mt-2 text-center text-[14px] leading-5 text-[#6b665e]">
          {isPending
            ? order?.paymentProvider === 'VNPAY'
              ? 'Thanh toán trên VNPay Sandbox. Giữ trang này mở để trạng thái được cập nhật tự động.'
              : simulation.status === 'on'
                ? 'Thanh toán giả lập, không trừ tiền thật. Dùng camera điện thoại quét QR để thanh toán.'
                : simulation.status === 'off'
                  ? 'Mở app ngân hàng, quét QR, sau đó nhập số tiền và nội dung chuyển khoản bên dưới.'
                  : ''
            : 'Thông tin giao dịch và thanh toán của đơn hàng.'}
        </p>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm font-bold text-[#6b665e]" role="status">
            <LoaderCircle size={18} className="animate-spin" /> Đang tạo đơn thanh toán...
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-2xl bg-[#fff4f5] p-4 text-center">
            <p role="alert" className="mb-3 mt-0 text-sm font-semibold text-[#a63240]"><Toast message={error} type="error" />{error}</p>
            <button type="button" onClick={onRetry} className="rounded-xl border border-[#f1c1c5] bg-white px-4 py-2 text-sm font-extrabold text-[#a63240]">
              Thử tạo đơn lại
            </button>
          </div>
        )}
        {order && !isExpired && (
          <>
            {order.status === 'PAID' && (
              <p className="mt-3 rounded-xl bg-[#eaf7ed] px-3 py-2 text-center text-[13px] font-extrabold text-[#23643a]">
                Đã thanh toán{order.paidAtUtc ? ` · ${formatDateTime(order.paidAtUtc)}` : ''}
              </p>
            )}
            {order.status === 'REJECTED' && (
              <div className="mt-3 rounded-xl bg-[#fff4f5] px-3 py-2 text-center text-[13px] font-extrabold text-[#a63240]">
                <p className="m-0">Đơn đã bị từ chối</p>
                {order.reviewNote && <p className="mb-0 mt-1 font-semibold">{order.reviewNote}</p>}
              </div>
            )}
            {remainingSeconds !== null && (
              <p className="mt-3 rounded-xl bg-[#fff7e6] px-3 py-2 text-center text-[13px] font-extrabold text-[#795b19]">
                Hoàn tất thanh toán trong {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')}
              </p>
            )}
            {order.paymentProvider === 'VNPAY' ? (
              <div className="mt-3 rounded-[18px] bg-[#faf9f6] p-4 text-center">
                <div className="flex items-center justify-between gap-3 border-b border-[#e9e5dd] pb-3">
                  <span className="text-[13px] font-semibold text-[#6b665e]">Trạng thái</span>
                  <span className={`rounded-full px-2.5 py-1 text-[12px] font-extrabold ${
                    order.status === 'PAID'
                      ? 'bg-[#eaf7ed] text-[#23643a]'
                      : order.status === 'REJECTED'
                        ? 'bg-[#fff4f5] text-[#a63240]'
                        : 'bg-[#fff7e6] text-[#795b19]'
                  }`}>
                    {paymentStatusLabel(order.status)}
                  </span>
                </div>
                {order.status === 'PENDING' && order.checkoutUrl && (
                  <a
                    href={order.checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffe08a] px-5 py-3 font-baloo text-base font-extrabold text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5"
                  >
                    Mở trang thanh toán VNPay Sandbox
                  </a>
                )}
                {order.status === 'PENDING' && !order.checkoutUrl && (
                  <p role="alert" className="mb-0 mt-4 text-sm font-bold text-[#a63240]">
                    Chưa tạo được liên kết VNPay. Vui lòng liên hệ quản trị viên.
                  </p>
                )}
                <p className="mb-0 mt-3 text-[11px] leading-4 text-[#777166]">
                  {order.status === 'PENDING'
                    ? `Đơn #${order.id} sẽ tự xác nhận sau khi VNPay gửi IPN.`
                    : `Mã đơn #${order.id} · ${paymentStatusLabel(order.status)}.`}
                </p>
              </div>
            ) : simulation.status === 'loading' ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm font-bold text-[#6b665e]" role="status">
                <LoaderCircle size={18} className="animate-spin" /> Đang tạo mã QR...
              </div>
            ) : simulation.status === 'error' ? (
              <p role="alert" className="mt-4 text-center text-sm font-bold text-[#a63240]">{simulation.message}</p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] sm:items-center">
                <div className="flex flex-col items-center">
                  <div className="w-full max-w-[190px] overflow-hidden rounded-[18px] border-2 border-[#222] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.10)] sm:max-w-[250px]">
                    {isSimulated ? (
                      <QRCodeSVG value={simulation.qrUrl} size={256} marginSize={1} title="Mã QR VNPAY giả lập" className="block h-auto w-full" />
                    ) : (
                      <img
                        src="/assets/qr-payment.jpg"
                        alt="Mã QR VietQR nhận thanh toán qua MB Bank"
                        className="block h-auto w-full rounded-[14px]"
                      />
                    )}
                  </div>
                  <p className="mb-0 mt-2 text-center text-[11px] leading-4 text-[#777166]">
                    {isSimulated ? 'QR VNPAY giả lập, app ngân hàng không chuyển tiền được.' : 'QR điền sẵn tài khoản nhận tiền.'}
                  </p>
                </div>
                <div>
                  <div className="rounded-[18px] bg-[#faf9f6] px-3 py-1 sm:px-4">
                    <div className="flex items-center justify-between gap-3 border-b border-[#e9e5dd] py-2">
                      <span className="text-[13px] font-semibold text-[#6b665e]">Trạng thái</span>
                      <span className={`rounded-full px-2.5 py-1 text-[12px] font-extrabold ${
                        order.status === 'PAID'
                          ? 'bg-[#eaf7ed] text-[#23643a]'
                          : order.status === 'REJECTED'
                            ? 'bg-[#fff4f5] text-[#a63240]'
                            : 'bg-[#fff7e6] text-[#795b19]'
                      }`}>
                        {paymentStatusLabel(order.status)}
                      </span>
                    </div>
                    <PaymentDetail label="Số tài khoản" value={isSimulated ? '0000000000' : '0352447642'} onCopy={copyValue} copied={copiedLabel === 'Số tài khoản'} />
                    <PaymentDetail label="Ngân hàng" value={isSimulated ? 'VNPAY giả lập' : 'MBBank'} onCopy={copyValue} copied={copiedLabel === 'Ngân hàng'} />
                    <PaymentDetail label="Chủ tài khoản" value={isSimulated ? 'TAI KHOAN THU NGHIEM' : 'Nguyễn Tiến Trung'} onCopy={copyValue} copied={copiedLabel === 'Chủ tài khoản'} />
                    <PaymentDetail label="Số tiền" value={formatAmount(order.amount)} onCopy={copyValue} copied={copiedLabel === 'Số tiền'} />
                    <div className="border-t border-dashed border-[#d9d3c8] py-2">
                      <PaymentDetail label="Nội dung chuyển khoản" value={order.transferContent} onCopy={copyValue} copied={copiedLabel === 'Nội dung chuyển khoản'} />
                      <p className="mb-0 mt-1 text-[11px] font-bold leading-4 text-[#e84d42]">
                        {isSimulated ? 'QR đã gắn sẵn mã đơn, bạn không cần nhập.' : 'Nhập đúng mã đơn để admin đối soát.'}
                      </p>
                    </div>
                  </div>
                  <p className="mb-0 mt-2 text-center text-[11px] leading-4 text-[#777166]">
                    {order.status === 'PENDING'
                      ? isSimulated
                        ? `Đơn #${order.id} sẽ tự xác nhận sau khi thanh toán trên điện thoại.`
                        : `Đơn #${order.id} chờ xác nhận sau khi admin đối chiếu giao dịch.`
                      : `Mã đơn #${order.id} · ${paymentStatusLabel(order.status)}.`}
                  </p>
                </div>
              </div>
            )}
          </>
        )}
        {order && isExpired && (
          <div role="status" className="mt-5 rounded-2xl bg-[#fff4f5] p-5 text-center text-sm font-bold text-[#a63240]">
            <p className="m-0">Trạng thái: Hết hạn</p>
            <p className="mb-0 mt-2">
              Đơn thanh toán đã hết hạn sau 10 phút và không thể sử dụng lại mã chuyển khoản. Vui lòng chọn gói để tạo đơn mới.
            </p>
          </div>
        )}

        <Toast message={copiedLabel && `Đã sao chép ${copiedLabel.toLocaleLowerCase('vi-VN')}.`} onClose={() => setCopiedLabel('')} />
        <Toast message={copyError} type="error" onClose={() => setCopyError('')} />
      </div>
    </dialog>
  )
}

function PackageCard({ plan, onSelect, isAdmin, isOwned }) {
  const skills = plan.includedSkills
    .map((code) => skillLabels[code] || code)
    .join(' + ')
  const pricePerDay = plan.amount / plan.durationDays
  const isPopular = plan.displayBadge === 'POPULAR'
  const isBestValue = plan.displayBadge === 'BEST_VALUE'
  const cardStyle = isPopular
    ? 'z-[3] border-[6px] border-[#111] bg-[#fff3c9] shadow-[14px_14px_0_rgba(0,0,0,0.3)] md:-translate-y-2 md:scale-[1.05]'
    : isBestValue
      ? 'border-4 border-[#111] bg-[#ffe4e1] shadow-[8px_8px_0_rgba(0,0,0,0.16)]'
      : 'border-4 border-[#111] bg-white shadow-[8px_8px_0_rgba(0,0,0,0.12)]'

  return (
    <article className={`relative flex h-full flex-col rounded-[20px] ${cardStyle}`}>
      {isPopular && (
        <div className="absolute -top-[22px] left-1/2 z-[2] -translate-x-1/2 -rotate-3 whitespace-nowrap rounded-[30px] border-[3px] border-[#111] bg-[#ff5a36] px-[22px] py-2 font-baloo text-[15px] font-bold text-white shadow-[4px_4px_0_rgba(0,0,0,0.3)]">
          🔥 PHỔ BIẾN
        </div>
      )}
      {isBestValue && (
        <div className="absolute -top-[18px] left-1/2 z-[2] -translate-x-1/2 -rotate-3 whitespace-nowrap rounded-[30px] border-[3px] border-[#111] bg-[#ff9f45] px-[18px] py-1.5 font-baloo text-[13px] font-bold text-[#111]">
          TIẾT KIỆM NHẤT
        </div>
      )}
      <div className={`flex flex-1 flex-col px-5 pb-6 ${isPopular ? 'pt-9' : isBestValue ? 'pt-8' : 'pt-6'} sm:px-6`}>
        <p className="mb-2 inline-flex self-start rounded-full border-2 border-[#111] bg-[#ffe08a] px-3 py-1 text-[11px] font-extrabold">
          {plan.packageType === 'SINGLE_SKILL' ? 'GÓI 1 KỸ NĂNG' : 'GÓI NHIỀU KỸ NĂNG'}
        </p>
        <h3 className="font-baloo text-[20px] font-extrabold leading-tight text-[#111]">{plan.name}</h3>
        <p className="mt-2 text-sm font-bold text-[#555]">{skills}</p>
        <div className="mt-4">
          <p className="font-baloo text-[34px] font-extrabold leading-none text-[#111]">{formatAmount(plan.amount)}</p>
          <p className="mt-1 inline-flex max-w-full rounded-[10px] border-2 border-[#111] bg-[#ffe08a] px-2.5 py-[3px] text-[12px] font-bold text-[#111]">
            {plan.durationDays} ngày · ~{formatAmount(pricePerDay)} / ngày
          </p>
        </div>
        <p className="mt-4 text-sm leading-6 text-[#444]">{plan.description}</p>
        <div className="my-3 h-[4px] rounded-sm bg-[#111]" />
        <FeatureList features={plan.features} checkColor="#5a8dff" />
        <button
          type="button"
          onClick={() => onSelect(plan)}
          disabled={isAdmin}
          className={`mt-auto flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border-[3px] border-[#111] p-3 text-center font-baloo font-bold transition-transform hover:-translate-y-1 ${
            isPopular
              ? 'mt-6 bg-[#ff5a36] text-[17px] text-white shadow-[6px_6px_0_#111]'
              : 'mt-6 bg-[#ffe08a] text-[15px] text-[#111] shadow-[4px_4px_0_#111]'
          }`}
        >
          {isAdmin ? 'ADMIN TOÀN QUYỀN' : <>{isOwned ? 'GIA HẠN GÓI' : 'CHỌN GÓI NÀY'} <ArrowRight size={17} aria-hidden="true" /></>}
        </button>
      </div>
    </article>
  )
}
function PremiumPage() {
  const navigate = useNavigate()
  const user = getCurrentUser()
  const currentUserId = user?.userId ?? user?.id ?? null
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN'
  const isAuthenticated = Boolean(getAuthenticatedToken() && currentUserId !== null)
  const [paymentState, setPaymentState] = useState(null)
  const [packageState, setPackageState] = useState({ packages: [], loading: true, error: '' })
  const [overviewState, setOverviewState] = useState({
    userId: null,
    data: null,
    loading: false,
    error: '',
  })
  const [loadingOrderId, setLoadingOrderId] = useState(null)
  // null: chưa bấm, dùng mặc định (chỉ sổ ra khi chưa có giao dịch nào).
  const [historyToggled, setHistoryToggled] = useState(null)
  // Gói mới trùng kỹ năng với gói đang có: hỏi lại trước khi tạo đơn.
  const [overlapWarning, setOverlapWarning] = useState(null)
  const overviewLoading = isAuthenticated &&
    (overviewState.userId !== currentUserId || overviewState.loading)
  const overview = overviewState.data
  const overviewError = overviewState.error
  const historyOpen = historyToggled ?? (!overviewLoading && !overview?.orders?.length)
  const singleSkillPackages = packageState.packages.filter(
    (plan) => plan.packageType === 'SINGLE_SKILL',
  )
  const multiSkillPackages = packageState.packages.filter(
    (plan) => plan.packageType === 'MULTI_SKILL',
  )
  const orderRequestId = useRef(0)
  const creatingOrder = useRef(false)
  const activeOrderId = paymentState?.order?.status === 'PENDING'
    ? paymentState.order.id
    : null

  useEffect(() => {
    let active = true
    getPaymentPlans()
      .then((packages) => {
        if (active) setPackageState({ packages, loading: false, error: '' })
      })
      .catch((error) => {
        if (active) setPackageState({ packages: [], loading: false, error: error.message })
      })

    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    if (!isAuthenticated) return () => { active = false }
    getMyPaymentOverview()
      .then((data) => {
        if (active) {
          setOverviewState({ userId: currentUserId, data, loading: false, error: '' })
        }
      })
      .catch((error) => {
        if (active) setOverviewState({ userId: currentUserId, data: null, loading: false, error: error.message })
      })

    return () => { active = false }
  }, [isAuthenticated, currentUserId])

  useEffect(() => {
    if (!isAuthenticated || activeOrderId === null) {
      return undefined
    }

    let active = true
    let refreshing = false
    const refreshPaymentStatus = async () => {
      if (refreshing) return
      refreshing = true
      try {
        const data = await getMyPaymentOverview()
        if (!active) return

        setOverviewState({ userId: currentUserId, data, loading: false, error: '' })
        const latestOrder = data.orders?.find((item) => item.id === activeOrderId)
        setPaymentState((previous) => {
          if (previous?.order?.id !== activeOrderId) return previous
          return {
            ...previous,
            order: latestOrder || { ...previous.order, status: 'EXPIRED' },
          }
        })
      } catch (error) {
        if (active) {
          setOverviewState((previous) => ({
            ...previous,
            userId: currentUserId,
            loading: false,
            error: error.message,
          }))
        }
      } finally {
        refreshing = false
      }
    }

    const timer = window.setInterval(refreshPaymentStatus, 3000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [isAuthenticated, currentUserId, activeOrderId])

  async function createOrderForPlan(plan) {
    if (creatingOrder.current) return
    creatingOrder.current = true
    const requestId = ++orderRequestId.current
    setPaymentState({ plan, order: null, loading: true, error: '' })
    try {
      const order = await createPaymentOrder(plan.code)
      if (requestId !== orderRequestId.current) return
      setPaymentState({ plan, order, loading: false, error: '' })
      try {
        const data = await getMyPaymentOverview()
        setOverviewState({ userId: currentUserId, data, loading: false, error: '' })
      } catch (error) {
        setOverviewState((previous) => ({
          ...previous,
          userId: currentUserId,
          loading: false,
          error: error.message,
        }))
      }
    } catch (error) {
      if (requestId === orderRequestId.current) {
        setPaymentState({ plan, order: null, loading: false, error: error.message })
      }
    } finally {
      if (requestId === orderRequestId.current) creatingOrder.current = false
    }
  }

  const ownedPlanCodes = new Set(overview?.activePackages?.map((active) => active.planCode))

  async function selectPlan(plan) {
    if (isAdmin) return
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/premium' } })
      return
    }
    // Hỏi lại server để không bỏ sót gói vừa được thanh toán trên điện thoại.
    let data = overview
    try {
      data = await getMyPaymentOverview()
      setOverviewState({ userId: currentUserId, data, loading: false, error: '' })
    } catch (error) {
      console.error('Unable to refresh active packages:', error)
    }
    // Gia hạn đúng gói đang có thì không cần hỏi.
    const overlapping = (data?.activePackages ?? []).filter((active) =>
      active.planCode !== plan.code &&
      active.includedSkills.some((skill) => plan.includedSkills.includes(skill)))
    if (overlapping.length > 0) {
      setOverlapWarning({ plan, overlapping })
      return
    }
    createOrderForPlan(plan)
  }

  function closePaymentDialog() {
    orderRequestId.current += 1
    creatingOrder.current = false
    setPaymentState(null)
  }

  async function showOrderDetails(order) {
    setLoadingOrderId(order.id)
    try {
      const data = await getMyPaymentOverview()
      setOverviewState({ userId: currentUserId, data, loading: false, error: '' })
      const latestOrder = data.orders?.find((item) => item.id === order.id)
      const detailOrder = latestOrder || (order.status === 'PENDING' ? { ...order, status: 'EXPIRED' } : null)

      if (!detailOrder) {
        setOverviewState({
          userId: currentUserId,
          data,
          loading: false,
          error: 'Không tìm thấy giao dịch này trong lịch sử thanh toán.',
        })
        return
      }

      setPaymentState({
        plan: { code: detailOrder.planCode, name: detailOrder.planName, amount: detailOrder.amount },
        order: detailOrder,
        loading: false,
        error: '',
      })
    } catch (error) {
      setOverviewState((previous) => ({
        ...previous,
        userId: currentUserId,
        loading: false,
        error: error.message,
      }))
    } finally {
      setLoadingOrderId(null)
    }
  }

  return (
    <main className="min-h-screen bg-[#111] p-1.5 font-nunito text-[#111] sm:p-2">
      <div className="relative min-h-screen w-full overflow-hidden rounded-[20px] border-[10px] border-[#111] bg-[#6b8944] bg-[radial-gradient(rgba(255,255,255,0.35)_2px,transparent_2px)] bg-[length:32px_32px] p-4 pt-0 sm:rounded-[28px] sm:border-[14px] sm:p-9 sm:pt-13">
        <div className="pointer-events-none absolute right-[70px] top-5 z-[1] animate-[spin_6s_linear_infinite] text-[28px]" aria-hidden="true">✦</div>
        <div className="pointer-events-none absolute right-6 top-4 z-[1] animate-[spin_5s_linear_infinite_reverse] text-[18px]" aria-hidden="true">✦</div>
        <div className="pointer-events-none absolute bottom-[30px] left-10 z-[3] animate-[bounce_5s_ease-in-out_infinite] text-[26px]" aria-hidden="true">☁️</div>
        <div className="pointer-events-none absolute bottom-[60px] right-[50px] z-[3] animate-[spin_7s_linear_infinite] text-[20px]" aria-hidden="true">✦</div>

        <div className="relative z-[2] mx-auto mt-5 max-w-[1400px]">
          <LinkButton
            to="/"
            backgroundColor="bg-white"
            textColor="text-black"
            className="mb-5 px-10 py-2"
          >
            <ArrowLeft size={16} />
            Trở về
          </LinkButton>

          <section className="mb-9 overflow-hidden rounded-[20px] border-4 border-[#111] bg-white shadow-[14px_14px_0_rgba(0,0,0,0.15)]">
            <div className="flex items-center gap-2.5 border-b-4 border-[#111] bg-[linear-gradient(90deg,#ff9f45,#ff5a36)] px-4 py-3.5 sm:px-6">
              <div className="flex-1 text-center font-baloo text-[12px] font-bold text-[#111] sm:text-[16px]">
                THE IELTS DICTIONARY - HỌC IELTS TỪNG BƯỚC
              </div>
            </div>
            <div className="px-5 pb-5 pt-5 text-center sm:px-10 sm:pt-5">
              <h1 className=" font-baloo text-[30px] font-extrabold text-[#111] sm:text-[42px]">
                BẢNG GIÁ GÓI LUYỆN IELTS
              </h1>
              <p className="mx-auto max-w-3xl text-[15px] leading-7 text-[#555] sm:text-[17px]">
                Nền tảng học tập toàn diện, công nghệ cao — đưa bạn đến mục tiêu mình mong muốn.
              </p>
              <p className="mx-auto mt-2 inline-flex rounded-full border-2 border-[#111] bg-[#e8f0ff] px-4 py-2 font-baloo text-sm font-bold text-[#111] shadow-[3px_3px_0_#111]">
                Học từ vựng và ngữ pháp miễn phí - không cần đầu tư chi phí
              </p>
            </div>
          </section>

          {!isAuthenticated && (
            <section className="mb-8 rounded-[18px] border-[3px] border-[#111] bg-white px-5 py-4 shadow-[6px_6px_0_rgba(0,0,0,0.12)]">
              <p className="m-0 font-baloo text-sm font-bold text-[#111]">
                Đăng nhập để tạo đơn chuyển khoản riêng và xem lịch sử mua gói của bạn.
              </p>
            </section>
          )}

          {isAuthenticated && !isAdmin && (
            <section className="mb-8 rounded-[18px] border-[3px] border-[#111] bg-white p-4 shadow-[8px_8px_0_rgba(0,0,0,0.12)] sm:p-5">
              <h2 className="m-0 font-baloo text-xl font-extrabold text-[#111]">Gói của bạn</h2>
              {overviewLoading ? (
                <p className="mb-0 mt-2 text-sm text-[#555]">Đang tải thông tin gói...</p>
              ) : overviewError ? (
                <p role="alert" className="mb-0 mt-2 text-sm font-semibold text-[#a63240]"><Toast message={overviewError} type="error" />{overviewError}</p>
              ) : overview?.activePackages?.length ? (
                <div className="mt-3 overflow-x-auto">
                  <table className={tableStyle}>
                    <thead><tr><th>Gói</th><th>Kỹ năng</th><th>Hạn đến</th><th>Trạng thái</th></tr></thead>
                    <tbody>
                      {overview.activePackages.map((active) => (
                        <tr key={active.planCode}>
                          <td className="whitespace-nowrap font-bold">{active.planName}</td>
                          <td>{active.includedSkills.map((code) => skillLabels[code] || code).join(' + ')}</td>
                          <td className="whitespace-nowrap">{formatDateTime(active.expiresAtUtc)}</td>
                          <td><span className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-bold ${statusStyles.PAID}`}>Đang hoạt động</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mb-0 mt-2 text-sm text-[#555]">Bạn chưa có gói Premium đang hoạt động.</p>
              )}

              <div className="mt-4 border-t border-[#e4e7ed] pt-4">
                <h3 className="m-0">
                  <button
                    type="button"
                    onClick={() => setHistoryToggled(!historyOpen)}
                    aria-expanded={historyOpen}
                    aria-controls="purchase-history"
                    className="flex w-full items-center justify-between gap-3 rounded-xl border-2 border-[#111] bg-white px-4 py-2.5 font-baloo text-base font-extrabold text-[#111] transition-colors hover:bg-[#fff3c9]"
                  >
                    <span>Lịch sử mua gói{overview?.orders?.length ? ` (${Math.min(overview.orders.length, 10)})` : ''}</span>
                    <ChevronDown size={20} aria-hidden="true" className={`transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
                  </button>
                </h3>
                <div id="purchase-history" hidden={!historyOpen} className="mt-3">
                {overviewLoading ? (
                  <p className="m-0 text-xs text-[#6b7080]">Đang tải lịch sử...</p>
                ) : overview?.orders?.length ? (
                  <div className="overflow-x-auto">
                    <table className={tableStyle}>
                      <thead><tr><th>Mã đơn</th><th>Gói</th><th>Số tiền</th><th>Ngày tạo</th><th>Trạng thái</th><th>Chi tiết</th></tr></thead>
                      <tbody>
                        {overview.orders.slice(0, 10).map((order) => (
                          <tr key={order.id}>
                            <td className="font-mono font-bold">{order.transferContent}</td>
                            <td>{order.planName}</td>
                            <td className="whitespace-nowrap font-bold">{formatAmount(order.amount)}</td>
                            <td className="whitespace-nowrap">{formatDateTime(order.createdAtUtc)}</td>
                            <td><span className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-bold ${statusStyles[order.status] || statusStyles.PENDING}`}>{paymentStatusLabel(order.status)}</span></td>
                            <td>
                              <button
                                type="button"
                                onClick={() => showOrderDetails(order)}
                                disabled={loadingOrderId !== null}
                                className="whitespace-nowrap rounded-lg border-2 border-[#111] bg-[#ffe08a] px-3 py-1.5 font-bold text-[#111] transition-colors hover:bg-[#ffcf4d]"
                              >
                                {loadingOrderId === order.id ? 'Đang tải...' : 'Xem chi tiết'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="m-0 text-xs text-[#6b7080]">Chưa có giao dịch nào.</p>
                )}
                </div>
              </div>
            </section>
          )}

          {packageState.loading && (
            <p className="rounded-xl bg-white p-6 text-center font-bold" role="status">Đang tải các gói học...</p>
          )}
          {packageState.error && (
            <p className="rounded-xl bg-white p-6 text-center font-bold text-red-700" role="alert">
              Không thể tải các gói học: {packageState.error}
            </p>
          )}
          {!packageState.loading && !packageState.error && packageState.packages.length === 0 && (
            <p className="rounded-xl bg-white p-6 text-center font-bold">Hiện chưa có gói học nào đang được mở bán.</p>
          )}

          {singleSkillPackages.length > 0 && (
            <section id="skill-plans" aria-labelledby="skill-plans-label" className="mb-14 scroll-mt-6">
              <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[18px] border-[3px] border-[#111] bg-[#ffe08a] px-4 py-3 shadow-[8px_8px_0_rgba(0,0,0,0.12)] sm:gap-4 sm:px-5">
                <h2 id="skill-plans-label" className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 font-baloo text-[13px] font-extrabold uppercase tracking-wide text-[#111] sm:px-5">
                  Gói theo một kỹ năng
                </h2>
                <p className="flex-1 font-baloo text-[13px] font-extrabold leading-5 sm:text-[15px]">
                  Chọn gói tập trung vào kỹ năng bạn muốn cải thiện.
                </p>
                <p className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 text-sm font-bold text-[#111]">
                  Vocab + Grammar vẫn miễn phí
                </p>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {singleSkillPackages.map((plan) => (
                  <PackageCard key={plan.code} plan={plan} onSelect={selectPlan} isAdmin={isAdmin} isOwned={ownedPlanCodes.has(plan.code)} />
                ))}
              </div>
            </section>
          )}

          {multiSkillPackages.length > 0 && (
            <section id="all-skills" aria-labelledby="all-skills-label" className="mb-8 scroll-mt-6">
              <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[18px] border-[3px] border-[#111] bg-[#ffe08a] px-4 py-3 shadow-[8px_8px_0_rgba(0,0,0,0.12)] sm:gap-4 sm:px-5">
                <h2 id="all-skills-label" className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 font-baloo text-[13px] font-extrabold uppercase tracking-wide text-[#111] sm:px-5">
                  Gói nhiều kỹ năng
                </h2>
                <p className="flex-1 font-baloo text-[13px] font-extrabold leading-5 sm:text-[15px]">
                  Luyện kết hợp các kỹ năng được liệt kê trong từng gói.
                </p>
                <p className="rounded-full border-[3px] border-[#111] bg-white px-4 py-2 text-sm font-bold text-[#111]">
                  Vocab + Grammar vẫn miễn phí
                </p>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {multiSkillPackages.map((plan) => (
                  <PackageCard key={plan.code} plan={plan} onSelect={selectPlan} isAdmin={isAdmin} isOwned={ownedPlanCodes.has(plan.code)} />
                ))}
              </div>
            </section>
          )}

        </div>
      </div>
      {overlapWarning && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby="overlap-title" className="w-full max-w-md rounded-[22px] border-4 border-[#111] bg-white p-5 text-center shadow-[8px_8px_0_rgba(0,0,0,0.25)]">
            <h2 id="overlap-title" className="m-0 font-baloo text-xl font-extrabold">Bạn đã có một phần gói này</h2>
            <p className="mb-2 mt-3 text-sm leading-6 text-[#444]">
              Gói <strong>{overlapWarning.plan.name}</strong> trùng kỹ năng với gói bạn đang dùng:
            </p>
            <ul className="m-0 list-none p-0 text-sm font-bold">
              {overlapWarning.overlapping.map((active) => (
                <li key={active.planCode}>{active.planName} (đến {formatDateTime(active.expiresAtUtc)})</li>
              ))}
            </ul>
            <p className="mb-0 mt-2 text-sm leading-6 text-[#444]">
              Nếu vẫn mua, hai gói chạy song song và thời gian trùng nhau không được cộng thêm.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button type="button" autoFocus onClick={() => setOverlapWarning(null)} className="rounded-xl border-2 border-[#111] bg-white px-5 py-2.5 font-baloo font-bold">
                Để sau
              </button>
              <button
                type="button"
                onClick={() => {
                  const { plan } = overlapWarning
                  setOverlapWarning(null)
                  createOrderForPlan(plan)
                }}
                className="rounded-xl border-2 border-[#111] bg-[#ffe08a] px-5 py-2.5 font-baloo font-bold shadow-[4px_4px_0_#111]"
              >
                Vẫn mua
              </button>
            </div>
          </div>
        </div>
      )}
      {paymentState && (
        <PaymentDialog
          {...paymentState}
          onRetry={() => createOrderForPlan(paymentState.plan)}
          onClose={closePaymentDialog}
        />
      )}
    </main>
  )
}

export default PremiumPage
