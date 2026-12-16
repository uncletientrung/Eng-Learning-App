import Toast from "../../components/ui/Toast";
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import PaymentDialog from './PaymentDialog'
import { formatAmount, formatDateTime, paymentStatusLabel } from './paymentFormat'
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

const tableStyle = 'w-full border-collapse text-left text-xs [&_th]:whitespace-nowrap [&_th]:bg-[#f1f3f7] [&_th]:px-3 [&_th]:py-2 [&_th]:font-black [&_td]:border-t [&_td]:border-[#e4e7ed] [&_td]:px-3 [&_td]:py-2.5'

const statusStyles = {
  PENDING: 'bg-amber-50 text-amber-700',
  PAID: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-red-50 text-red-700',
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
                IELTSUNNY - HỌC IELTS TỪNG BƯỚC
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
