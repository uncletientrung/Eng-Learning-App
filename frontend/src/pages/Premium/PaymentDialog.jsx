import { useEffect, useRef, useState } from 'react'
import { Check, Clock3, Copy, LoaderCircle, X } from 'lucide-react'
import Toast from '../../components/ui/Toast'
import PaymentQr from './PaymentQr'
import { formatAmount, formatDateTime, paymentStatusLabel } from './paymentFormat'
import { usePaymentSimulation } from './usePaymentSimulation'

const RECEIVER = { bank: 'MB Bank', account: '0352447642', name: 'NGUYEN TIEN TRUNG' }

const statusStyles = {
  PENDING: 'bg-[#fff3c9] text-[#795b19]',
  PAID: 'bg-[#dcf5e3] text-[#1d6337]',
  REJECTED: 'bg-[#ffe4e6] text-[#a63240]',
}

function StatusPill({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-extrabold ${statusStyles[status] || statusStyles.PENDING}`}>
      <span className={`size-2 rounded-full bg-current ${status === 'PENDING' ? 'animate-pulse motion-reduce:animate-none' : ''}`} aria-hidden="true" />
      {paymentStatusLabel(status)}
    </span>
  )
}

function Detail({ label, value, onCopy, copied, highlight = false }) {
  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-2.5 ${highlight ? 'bg-[#fff3c9]' : ''}`}>
      <div className="min-w-0">
        <dt className="text-[12px] font-bold text-[#6b665e]">{label}</dt>
        <dd className={`m-0 select-all break-words font-extrabold text-[#171717] ${highlight ? 'font-mono text-[17px] tracking-wide' : 'text-[15px]'}`}>{value}</dd>
      </div>
      <button
        type="button"
        onClick={() => onCopy(label, value)}
        className={`grid size-9 shrink-0 place-items-center rounded-[10px] border-2 border-[#111] transition-colors ${copied ? 'bg-[#8ce0a4]' : 'bg-white hover:bg-[#e8ebff]'}`}
        aria-label={`Sao chép ${label.toLowerCase()}`}
        title={copied ? 'Đã sao chép' : `Sao chép ${label.toLowerCase()}`}
      >
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      </button>
    </div>
  )
}

function Countdown({ seconds, total }) {
  const urgent = seconds <= 60
  return (
    <div className="mt-4 rounded-[14px] border-2 border-[#111] bg-white px-4 py-2.5">
      <div className="flex items-center justify-between gap-3 text-[13px] font-extrabold">
        <span className="flex items-center gap-2"><Clock3 size={16} aria-hidden="true" /> Thời gian còn lại</span>
        <span className={`font-mono text-[17px] tabular-nums ${urgent ? 'text-[#d42440]' : ''}`}>
          {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e8ebff]" aria-hidden="true">
        <span className={`block h-full rounded-full transition-[width] duration-1000 ease-linear ${urgent ? 'bg-[#e4002b]' : 'bg-[#2a35c9]'}`} style={{ width: `${Math.min(100, (seconds / total) * 100)}%` }} />
      </div>
    </div>
  )
}

/** Thẻ xanh bên trái: mã QR khi chờ thanh toán, kết quả khi đơn đã xử lý. */
function BankCard({ order, simulation }) {
  const simulated = simulation.status === 'on'
  const done = order.status !== 'PENDING'
  const paid = order.status === 'PAID'
  return (
    <div className="relative isolate flex flex-col overflow-hidden rounded-[22px] border-[3px] border-[#111] bg-linear-160 from-[#3d4bec] to-[#141a7a] p-4 text-white">
      <span className="absolute -right-16 -top-20 -z-10 size-52 rounded-full bg-white/10" aria-hidden="true" />
      <span className="absolute -bottom-20 -left-14 -z-10 size-48 rounded-full bg-white/8" aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[16px] font-extrabold">
          <span className="grid size-9 place-items-center rounded-[11px] bg-white text-[14px] font-black text-[#141a7a]" aria-hidden="true">MB</span>
          {RECEIVER.bank}
        </span>
        {simulated && <span className="rounded-full bg-[#ffe08a] px-3 py-1 text-[12px] font-extrabold text-[#111]">Giả lập</span>}
      </div>

      {done ? (
        <div className="flex flex-1 flex-col items-center justify-center py-9 text-center">
          <span className={`grid size-24 place-items-center rounded-full border-[6px] border-white/35 text-white ${paid ? 'bg-[#20b15a]' : 'bg-[#e4002b]'}`}>
            {paid ? <Check size={50} strokeWidth={3.5} aria-hidden="true" /> : <X size={50} strokeWidth={3.5} aria-hidden="true" />}
          </span>
          <strong className="mt-4 font-baloo text-[22px] leading-tight">{paid ? 'Thanh toán thành công' : 'Đơn đã bị từ chối'}</strong>
          {paid && order.paidAtUtc && <span className="mt-1 text-[14px] font-semibold text-white/85">{formatDateTime(order.paidAtUtc)}</span>}
          {!paid && order.reviewNote && <span className="mt-1 text-[14px] font-semibold text-white/85">{order.reviewNote}</span>}
        </div>
      ) : (
        <div className="mx-auto mt-3 w-full max-w-[290px] overflow-hidden rounded-[18px] bg-white p-2">
          {simulated
            ? <PaymentQr value={simulation.qrUrl} title="Mã QR thanh toán giả lập" />
            : <img src="/assets/qr-payment.jpg" alt="Mã QR VietQR nhận thanh toán qua MB Bank" className="block h-auto w-full rounded-[12px]" />}
        </div>
      )}

      <div className="mt-auto pt-3 text-center">
        <span className="text-[13px] font-semibold text-white/85">Số tiền</span>
        <p className="m-0 font-baloo text-[30px] font-extrabold leading-none tabular-nums">{formatAmount(order.amount)}</p>
      </div>
    </div>
  )
}

function TransferContent({ order, simulation, remainingSeconds }) {
  const [copiedLabel, setCopiedLabel] = useState('')
  const [copyError, setCopyError] = useState('')
  const simulated = simulation.status === 'on'
  const isPending = order.status === 'PENDING'
  const totalSeconds = Math.max(1, (new Date(order.expiresAtUtc) - new Date(order.createdAtUtc)) / 1000) || 600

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

  const details = [
    ['Ngân hàng', RECEIVER.bank],
    ['Số tài khoản', RECEIVER.account],
    ['Chủ tài khoản', RECEIVER.name],
    ['Số tiền', formatAmount(order.amount)],
    ['Nội dung chuyển khoản', order.transferContent],
  ]

  return (
    <>
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <BankCard order={order} simulation={simulation} />
        <div className="flex min-w-0 flex-col">
          <div className="overflow-hidden rounded-[18px] border-[3px] border-[#111] bg-white">
            <div className="flex items-center justify-between gap-3 bg-[#f5f2ec] px-4 py-2.5">
              <span className="text-[14px] font-extrabold">Đơn #{order.id}</span>
              <StatusPill status={order.status} />
            </div>
            <dl className="m-0 divide-y divide-[#e9e5dd] border-t border-[#e9e5dd]">
              {details.map(([label, value]) => (
                <Detail key={label} label={label} value={value} onCopy={copyValue} copied={copiedLabel === label} highlight={label === 'Nội dung chuyển khoản'} />
              ))}
            </dl>
          </div>
          {isPending && remainingSeconds !== null && <Countdown seconds={remainingSeconds} total={totalSeconds} />}
          {isPending && (
            <p className="mb-0 mt-3 text-[13px] font-semibold leading-5 text-[#6b665e]">
              {simulated
                ? 'Giữ trang này mở, trạng thái tự cập nhật sau khi bạn xác nhận trên điện thoại.'
                : 'Đơn được kích hoạt sau khi admin đối chiếu giao dịch.'}
            </p>
          )}
        </div>
      </div>
      <Toast message={copiedLabel && `Đã sao chép ${copiedLabel.toLocaleLowerCase('vi-VN')}.`} onClose={() => setCopiedLabel('')} />
      <Toast message={copyError} type="error" onClose={() => setCopyError('')} />
    </>
  )
}

function VnpayContent({ order, remainingSeconds }) {
  const isPending = order.status === 'PENDING'
  return (
    <div className="mt-4 rounded-[18px] border-[3px] border-[#111] bg-white p-4 text-center">
      <div className="flex items-center justify-between gap-3 border-b border-[#e9e5dd] pb-3">
        <span className="text-[14px] font-extrabold">Đơn #{order.id}</span>
        <StatusPill status={order.status} />
      </div>
      {order.status === 'PAID' && order.paidAtUtc && <p className="mb-0 mt-3 text-[14px] font-bold">{formatDateTime(order.paidAtUtc)}</p>}
      {order.status === 'REJECTED' && order.reviewNote && <p className="mb-0 mt-3 text-[14px] font-bold text-[#a63240]">{order.reviewNote}</p>}
      {isPending && remainingSeconds !== null && (
        <p className="mb-0 mt-3 text-[14px] font-bold">
          Hoàn tất thanh toán trong {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')}
        </p>
      )}
      {isPending && order.checkoutUrl && (
        <a
          href={order.checkoutUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffe08a] px-5 py-3 font-baloo text-base font-extrabold text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5"
        >
          Mở trang thanh toán VNPay Sandbox
        </a>
      )}
      {isPending && !order.checkoutUrl && (
        <p role="alert" className="mb-0 mt-4 text-sm font-bold text-[#a63240]">
          Chưa tạo được liên kết VNPay. Vui lòng liên hệ quản trị viên.
        </p>
      )}
      {isPending && <p className="mb-0 mt-3 text-[13px] text-[#6b665e]">Giữ trang này mở, đơn sẽ tự xác nhận sau khi VNPay báo kết quả.</p>}
    </div>
  )
}

function Loading({ children }) {
  return (
    <div className="flex items-center justify-center gap-2 py-14 text-[15px] font-bold text-[#6b665e]" role="status">
      <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> {children}
    </div>
  )
}

export default function PaymentDialog({ plan, order, loading, error, onRetry, onClose }) {
  const dialogRef = useRef(null)
  const [now, setNow] = useState(0)
  const simulation = usePaymentSimulation(order)
  const orderId = order?.id
  const isPending = order?.status === 'PENDING'
  const expiresAt = isPending && order.expiresAtUtc ? new Date(order.expiresAtUtc).getTime() : null
  const remainingSeconds = expiresAt === null || now === 0
    ? null
    : Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const isExpired = order?.status === 'EXPIRED' || remainingSeconds === 0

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

  let content = null
  if (order && isExpired) {
    content = (
      <div role="status" className="mt-4 flex flex-col items-center rounded-[18px] border-[3px] border-[#111] bg-[#ffe4e6] px-5 py-9 text-center">
        <Clock3 size={44} className="text-[#a63240]" aria-hidden="true" />
        <strong className="mt-3 font-baloo text-[21px]">Đơn đã hết hạn</strong>
        <p className="mb-0 mt-1 max-w-sm text-[14px] font-semibold leading-6 text-[#6d2b35]">
          Mã chuyển khoản chỉ dùng được trong 10 phút. Hãy đóng cửa sổ này và chọn lại gói để tạo đơn mới.
        </p>
      </div>
    )
  } else if (order?.paymentProvider === 'VNPAY') {
    content = <VnpayContent order={order} remainingSeconds={remainingSeconds} />
  } else if (order && simulation.status === 'loading') {
    content = <Loading>Đang tạo mã QR...</Loading>
  } else if (order && simulation.status === 'error') {
    content = <p role="alert" className="mb-0 mt-5 text-center text-sm font-bold text-[#a63240]">{simulation.message}</p>
  } else if (order) {
    content = <TransferContent key={order.id} order={order} simulation={simulation} remainingSeconds={remainingSeconds} />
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
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(100%-24px,820px)] overflow-y-auto rounded-[26px] border-4 border-[#111] bg-[#fffdf8] p-0 font-nunito text-[#171717] backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="m-0 text-[13px] font-bold text-[#6b665e]">Thanh toán gói học</p>
            <h2 id="payment-dialog-title" className="m-0 font-baloo text-[22px] font-extrabold leading-tight sm:text-[26px]">
              {order?.planName || plan.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="grid size-10 shrink-0 place-items-center rounded-[12px] border-2 border-[#111] bg-white transition-colors hover:bg-[#ffe08a]"
            aria-label="Đóng cửa sổ thanh toán"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {loading && <Loading>Đang tạo đơn thanh toán...</Loading>}
        {error && (
          <div className="mt-5 rounded-2xl bg-[#ffe4e6] p-4 text-center">
            <p role="alert" className="mb-3 mt-0 text-sm font-semibold text-[#a63240]"><Toast message={error} type="error" />{error}</p>
            <button type="button" onClick={onRetry} className="rounded-xl border-2 border-[#111] bg-white px-4 py-2 text-sm font-extrabold">
              Thử tạo đơn lại
            </button>
          </div>
        )}
        {content}
      </div>
    </dialog>
  )
}
