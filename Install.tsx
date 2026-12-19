/// <reference types="vite/client" />
import { useEffect, useState } from 'react'
import { CircleCheck, Download, LoaderCircle, WifiOff } from 'lucide-react'

type InstallEvent = Event & { prompt(): Promise<unknown> }
let pending: InstallEvent | null = null
const update = () => window.dispatchEvent(new Event('installstate'))
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  pending = event as InstallEvent
  update()
})
window.addEventListener('appinstalled', () => {
  pending = null
  update()
})

async function prepare() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || !import.meta.env.PROD) return false
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', {scope:'./'})
    if (!reg.active && reg.installing) {
      const worker = reg.installing
      await new Promise<void>((resolve, reject) => {
        worker.onstatechange = () => {
          if (worker.state === 'activated') resolve()
          if (worker.state === 'redundant') reject()
        }
      })
    }
    await navigator.serviceWorker.ready
    return true
  } catch { return false }
}
const preparation = prepare()

export function useOfflineReady() {
  const [ready, setReady] = useState<boolean | null>(null)
  useEffect(() => { preparation.then(setReady) }, [])
  return ready
}

export function Install({ready}: {ready:boolean|null}) {
  const [available, setAvailable] = useState(!!pending)
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?:boolean}).standalone
  useEffect(() => {
    const refresh = () => setAvailable(!!pending)
    window.addEventListener('installstate', refresh)
    return () => window.removeEventListener('installstate', refresh)
  }, [])
  async function install() {
    const prompt = pending
    pending = null
    setAvailable(false)
    try { await prompt?.prompt() } catch { /* Manual instructions remain visible. */ }
  }
  return <div className="text-sm leading-7 text-slate-300">
    <div role="status" className="flex gap-2 items-center mb-3 text-cyan-300">
      {ready===null ? <><LoaderCircle className="animate-spin"/>جارٍ حفظ المشغّل…</> : ready ? <><CircleCheck/>جاهز للعمل بدون إنترنت</> : <><WifiOff/>تعذّر الحفظ. افتح رابط الموقع الآمن بالإنترنت وأعد تحميل الصفحة.</>}
    </div>
    {!standalone && <>
      {available && <button className="primary w-full mb-4" onClick={install}><Download/>تثبيت مشهد</button>}
      <p><b>أندرويد:</b> في Chrome، افتح قائمة ⋮ واختر «إضافة إلى الشاشة الرئيسية» ثم «تثبيت».</p>
      <p className="mt-2"><b>آيفون:</b> في Safari، اضغط على «مشاركة» ثم «إضافة إلى الشاشة الرئيسية» ثم «إضافة».</p>
      <p className="mt-2">بعد التثبيت، افتح مشهد من أيقونته أول مرة وأنت متصل وانتظر رسالة الجاهزية.</p>
    </>}
    <p className="mt-3 pt-3 border-t border-slate-700">الفيديوهات بتفضل على جهازك. اختَرها من جديد عند فتح المشغّل. مسح بيانات الموقع يزيل النسخة المحفوظة.</p>
  </div>
}
