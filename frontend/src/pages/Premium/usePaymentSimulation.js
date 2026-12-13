import { useEffect, useState } from 'react'
import { getPaymentSimulation } from '../../services/paymentApi'

// status: 'loading' | 'on' | 'off' | 'error'. QR chuyển khoản thật chỉ được hiện khi chắc chắn là 'off'.
export function usePaymentSimulation(order) {
  const orderId = order && order.paymentProvider !== 'VNPAY' ? order.id : null
  const [result, setResult] = useState({ orderId: null, status: 'loading' })

  useEffect(() => {
    if (orderId === null) return undefined

    let active = true
    getPaymentSimulation(orderId)
      .then((data) => {
        if (active) setResult({ orderId, status: 'on', qrUrl: data.qrUrl })
      })
      .catch((error) => {
        if (active) {
          setResult({ orderId, status: error.status === 404 ? 'off' : 'error', message: error.message })
        }
      })

    return () => { active = false }
  }, [orderId])

  return result.orderId === orderId ? result : { status: 'loading' }
}
