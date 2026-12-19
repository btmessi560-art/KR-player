import {useEffect,useRef,useState} from 'react'
import '@fontsource-variable/vazirmatn'
import {Install,useOfflineReady} from './Install'
import {Download,Play,Pause,FolderOpen,Keyboard,Settings,Volume2,VolumeX,RotateCcw,RotateCw,Maximize,Minimize,PictureInPicture2,RectangleHorizontal, Captions,Gauge,SlidersHorizontal,Camera,ChevronLeft,ListVideo,Plus,X,Trash2,Repeat,SkipForward,Check,Music2,Film,LoaderCircle} from 'lucide-react'

type Movie={name:string,url:string,sub?:string,subName?:string}
const titles={install:'التثبيت والعمل بدون إنترنت',keys:'اختصارات لوحة المفاتيح',settings:'إعدادات المشغّل',speed:'سرعة التشغيل',sub:'الترجمة',image:'ضبط الصورة'}
type Panel=keyof typeof titles
const clock=(s:number)=>[...(s>=3600?[Math.floor(s/3600)]:[]),Math.floor(s/60)%60,Math.floor(s)%60].map(n=>String(n).padStart(2,'0')).join(':')
const shortcuts=[['Space','تشغيل أو إيقاف مؤقت'],['← / →','تراجع أو تقدّم 10 ثوانٍ'],['↑ / ↓','رفع أو خفض الصوت'],['M','كتم الصوت'],['F','ملء الشاشة'],['C','إظهار أو إخفاء الترجمة'],['S','لقطة شاشة']]
function App(){
 const ready=useOfflineReady()
 const video=useRef<HTMLVideoElement>(null),box=useRef<HTMLDivElement>(null),picker=useRef<HTMLInputElement>(null),subs=useRef<HTMLInputElement>(null)
 const [list,setList]=useState<Movie[]>([]),[index,setIndex]=useState(0),[panel,setPanel]=useState<Panel|null>(null)
 const movie=list[index]
 const [playing,setPlaying]=useState(false),[time,setTime]=useState(0),[duration,setDuration]=useState(0),[volume,setVolume]=useState(1),[mute,setMute]=useState(false),[speed,setSpeed]=useState(1)
 const [full,setFull]=useState(false),[wide,setWide]=useState(false),[drag,setDrag]=useState(false),[idle,setIdle]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [caption,setCaption]=useState(true),[light,setLight]=useState(100),[contrast,setContrast]=useState(100),[fit,setFit]=useState<'contain'|'cover'|'fill'>('contain'),[loop,setLoop]=useState(false),[auto,setAuto]=useState(true)
 const noticeTimer=useRef(0),hideTimer=useRef(0)
 function notify(text:string,delay=2800){setNotice(text);clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>setNotice(''),delay)}
 function wake(){setIdle(false);clearTimeout(hideTimer.current);hideTimer.current=window.setTimeout(()=>setIdle(true),3000)}
 function pick(){picker.current?.click()}
 function add(files:FileList|null,append=false){
  const items=Array.from(files||[]).filter(f=>f.type.startsWith('video/')||/\.(mov|mp4|webm|mkv|avi|m4v|ogv)$/i.test(f.name)).map(f=>({name:f.name,url:URL.createObjectURL(f)}))
  if(!items.length)return notify('اختر ملف فيديو صالحًا')
  setList([...list,...items]);if(!append||!movie)setIndex(list.length);setPanel(null)
 }
 function remove(i:number){const m=list[i];URL.revokeObjectURL(m.url);if(m.sub)URL.revokeObjectURL(m.sub);setList(list.filter((_,n)=>n!==i));if(i<index||index===list.length-1)setIndex(Math.max(0,index-1))}
 function toggle(){const v=video.current!;if(!movie||error)return pick();if(v.paused)v.play().catch(()=>notify('تعذّر تشغيل الفيديو'));else v.pause()}
 function seek(t:number){if(duration)video.current!.currentTime=Math.max(0,Math.min(t,duration))}
 const pendingTap=useRef<{timer:number,side:number}|null>(null)
 function cancelTap(){
  if(pendingTap.current)clearTimeout(pendingTap.current.timer)
  pendingTap.current=null
 }
 useEffect(()=>cancelTap,[movie?.url,panel])
 function tapVideo(e:React.MouseEvent<HTMLVideoElement>){
  if(!movie||error)return
  const v=e.currentTarget
  const rect=v.getBoundingClientRect()
  const side=e.clientX<rect.left+rect.width/2?-1:1
  const double=pendingTap.current?.side===side
  cancelTap()
  wake()
  if(double){
   seek(v.currentTime+side*10)
   notify(side===1?'تقديم ١٠ ثوانٍ':'رجوع ١٠ ثوانٍ',700)
   return
  }
  const revealOnly=hidden&&matchMedia('(pointer: coarse)').matches
  pendingTap.current={side,timer:window.setTimeout(()=>{
   pendingTap.current=null
   if(!revealOnly)toggle()
  },300)}
 }
 function sound(n:number){const v=video.current!;v.volume=Math.min(1,Math.max(0,n));v.muted=n<=0;setMute(v.muted);setVolume(v.volume)}
 function silence(){if(volume===0)return sound(1);video.current!.muted=!mute;setMute(!mute)}
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(box.current?.requestFullscreen)await box.current.requestFullscreen();else setFull(!full)}catch{setFull(!full)}}
 async function pip(){if(!movie)return notify('افتح فيديو أولًا');try{if(document.pictureInPictureElement)await document.exitPictureInPicture();else await video.current!.requestPictureInPicture()}catch{notify('وضع صورة داخل صورة غير متاح على هذا المتصفح')}}
 function capture(){const v=video.current!;if(!movie||v.readyState<2)return notify('افتح فيديو أولًا');const canvas=document.createElement('canvas');canvas.width=v.videoWidth;canvas.height=v.videoHeight;const ctx=canvas.getContext('2d')!;ctx.filter=v.style.filter;ctx.drawImage(v,0,0);canvas.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`Mashhad-${Math.floor(time)}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})}
 async function subtitle(file?:File){if(!file||!movie)return;let text=(await file.text()).trim().replace(/\r/g,'');if(!text.includes('-->'))return notify('ملف الترجمة غير صالح');if(!text.startsWith('WEBVTT'))text='WEBVTT\n\n'+text.replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2');if(movie.sub)URL.revokeObjectURL(movie.sub);const sub=URL.createObjectURL(new Blob([text],{type:'text/vtt'}));setList(old=>old.map(m=>m.url===movie.url?{...m,sub,subName:file.name}:m));setCaption(true);setPanel(null)}
 useEffect(()=>{const v=video.current!;setTime(0);setDuration(0);setError('');setPlaying(false);setLoading(!!movie);wake();if(movie){v.src=movie.url;v.playbackRate=speed;v.play().catch(()=>{if(v.src===movie.url)setLoading(false)})}else{v.removeAttribute('src');v.load()}},[movie?.url])
 useEffect(()=>{const track=video.current?.textTracks[0];if(track)track.mode=caption?'showing':'disabled'},[caption,movie?.sub])
 useEffect(()=>{const change=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change)},[])
 useEffect(()=>{function key(e:KeyboardEvent){if(e.key==='Escape'){if(panel)setPanel(null);else if(!document.fullscreenElement)setFull(false);return}if(panel||e.altKey||e.ctrlKey||e.metaKey)return;const actions:Record<string,()=>void>={' ':toggle,arrowleft:()=>seek(time-10),arrowright:()=>seek(time+10),arrowup:()=>sound(volume+.1),arrowdown:()=>sound(volume-.1),f:fullscreen,m:silence,c:()=>movie?.sub?setCaption(!caption):setPanel('sub'),s:capture};const fn=actions[e.key.toLowerCase()];if(fn){e.preventDefault();wake();fn()}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)})
 const append=useRef(false)
 const tools=[{label:'الترجمة',icon:Captions,color:'#b69aff',fn:()=>setPanel('sub')},{label:'سرعة التشغيل',icon:Gauge,color:'#39d5fa',fn:()=>setPanel('speed')},{label:'ضبط الصورة',icon:SlidersHorizontal,color:'#ffb463',fn:()=>setPanel('image')},{label:'لقطة شاشة',icon:Camera,color:'#46e1af',fn:capture}]
 const range=(n:number)=>({background:`linear-gradient(to right,var(--blue) ${n}%,#ffffff45 ${n}%)`})
 const hidden=idle&&playing&&!panel&&!loading
 return <div className={wide?'wide':''}>
 <input hidden multiple ref={picker} type="file" accept="video/*,.mkv,.avi" onChange={e=>{add(e.target.files,append.current);append.current=false;e.target.value=''}} onClick={e=>{e.currentTarget.oncancel=()=>{append.current=false}}}/>
 <input hidden type="file" accept=".vtt,.srt" ref={subs} onChange={e=>{subtitle(e.target.files?.[0]);e.target.value=''}}/>
 <header><div className="shell flex items-center justify-between"><div className="brand flex items-center gap-2"><svg width="43" height="43" viewBox="0 0 44 44" fill="none"><path d="M5 10Q5 1 13 5L38 19Q44 22 38 26L13 40Q5 44 5 35Z" fill="#19cdfa"/><path d="M5 10Q5 1 13 5L38 19Q44 22 38 26L33 29L5 14Z" fill="#64e6ff"/><path d="M5 35Q5 44 13 40L33 29L25 24Z" fill="#009fee"/><path d="M14 14L29 22.5L14 31Z" fill="#071323"/></svg>مشهد</div>
 <nav className="flex items-center gap-3"><button className="relative" title="التثبيت والعمل بدون إنترنت" onClick={()=>setPanel('install')}><Download/>{ready&&<span className="absolute bottom-1 right-1 size-2 rounded-full bg-emerald-400"/>}</button><button title="الإعدادات" onClick={()=>setPanel('settings')}><Settings/></button><button className="keys" title="اختصارات لوحة المفاتيح" onClick={()=>setPanel('keys')}><Keyboard/></button><i/><button className="primary" onClick={pick}><FolderOpen/>فتح فيديو</button></nav></div></header>
 <main className="shell">
 <div ref={box} className={`stage ${full?'full':''} ${drag?'drag':''} ${hidden?'idle':''}`} onMouseMove={wake} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);add(e.dataTransfer.files)}}>
 {!movie&&<div className="poster"/>}
 <video ref={video} playsInline style={{objectFit:fit,filter:`brightness(${light}%) contrast(${contrast}%)`,visibility:movie?'visible':'hidden'}} onClick={tapVideo} onPlaying={()=>{setPlaying(true);setLoading(false);wake()}} onWaiting={()=>setLoading(true)} onCanPlay={()=>setLoading(false)} onPause={()=>setPlaying(false)} onLoadedMetadata={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)} onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onError={()=>{if(movie){setLoading(false);setError('تعذّر تشغيل الملف. جرّب فيديو بصيغة MP4')}}} loop={loop} onEnded={()=>{if(auto&&index+1<list.length)setIndex(index+1)}}>{movie?.sub&&<track key={movie.sub} src={movie.sub} kind="subtitles" label="ترجمة" default={caption}/>}</video>
 {(!movie||error)?<button className="welcome" onClick={pick}><span className="orb"><Play fill="currentColor"/></span><strong>{drag?'أفلت الفيديو هنا':'اختر فيديو للتشغيل'}</strong><small>{error||'أو اسحب وأفلت الفيديو هنا'}</small></button>:loading?<LoaderCircle className="center animate-spin"/>:!playing&&<button className="center orb" onClick={toggle} title="تشغيل"><Play fill="currentColor"/></button>}
 {movie&&!hidden&&<div className="filename truncate">{movie.name}</div>}
 <div className="controls" dir="ltr" onPointerDown={()=>{cancelTap();wake()}}>
 <input aria-label="موضع التشغيل" className="timeline" type="range" min="0" max={duration||1} step="0.05" value={time} style={range(duration?time/duration*100:0)} onChange={e=>seek(+e.target.value)}/>
 <div className="bar flex items-center"><button title={playing?'إيقاف مؤقت':'تشغيل'} onClick={toggle}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
 {[-10,10].map(n=><button key={n} className="skip" title={n<0?'رجوع 10 ثوانٍ':'تقديم 10 ثوانٍ'} onClick={()=>seek(time+n)}>{n<0?<RotateCcw/>:<RotateCw/>}<b>10</b></button>)}
 {list.length>index+1&&<button title="التالي" onClick={()=>setIndex(index+1)}><SkipForward/></button>}
 <button title="الصوت" onClick={silence}>{mute||!volume?<VolumeX/>:<Volume2/>}</button><input type="range" className="volume" aria-label="الصوت" min="0" max="1" step="0.01" style={range(mute?0:volume*100)} value={mute?0:volume} onChange={e=>sound(+e.target.value)}/>
 <span className="time">{clock(time)} <em>/</em> {clock(duration)}</span><div className="grow"/>
 <button title="سرعة التشغيل" className="rate" onClick={()=>setPanel('speed')}>{speed}x</button><button className={movie?.sub&&caption?'active':''} title="الترجمة" onClick={()=>setPanel('sub')}><Captions/></button><button className="extra" title="صورة داخل صورة" onClick={pip}><PictureInPicture2/></button><button className={'extra '+(wide?'active':'')} title="وضع السينما" onClick={()=>setWide(!wide)}><RectangleHorizontal/></button><button title="ملء الشاشة" onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>
 </div></div>
 {notice&&<div role="status" className="notice">{notice}</div>}
 {panel&&<div className="shade" onClick={()=>setPanel(null)}><section className="dialog" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="flex items-center justify-between mb-4"><h2>{titles[panel]}</h2><button title="إغلاق" onClick={()=>setPanel(null)}><X/></button></div>
 {panel==='install'&&<Install ready={ready}/>}
 {panel==='keys'&&shortcuts.map(([k,l])=><div className="row" key={k}>{l}<kbd dir="ltr">{k}</kbd></div>)}
 {panel==='speed'&&<div className="speed-grid">{[.25,.5,.75,1,1.25,1.5,1.75,2,2.25,2.5,2.75,3,3.25,3.5,3.75,4].map(s=><button className={'row '+(speed===s?'active':'')} key={s} onClick={()=>{setSpeed(s);video.current!.playbackRate=s;setPanel(null)}}><span dir="ltr">{s}x {s===1?'عادي':''}</span>{speed===s&&<Check/>}</button>)}</div>}
 {panel==='sub'&&<>{movie?.sub&&<><p className="truncate">{movie.subName}</p><button className="row" onClick={()=>setCaption(!caption)}>إظهار الترجمة<Switch on={caption}/></button></>}<p className="mb-4 text-slate-400">{movie?'يدعم ملفات الترجمة SRT و VTT':'افتح فيديو أولًا لإضافة ملف الترجمة'}</p><button className="primary" onClick={()=>movie?subs.current?.click():pick()}><FolderOpen/>{movie?'اختيار ملف ترجمة':'فتح فيديو'}</button></>}
 {panel==='settings'&&<><button className="row" onClick={()=>setAuto(!auto)}>تشغيل الفيديو التالي تلقائيًا<Switch on={auto}/></button><button className="row" onClick={()=>setLoop(!loop)}>تكرار الفيديو الحالي<Switch on={loop}/></button><button className="row" onClick={()=>{setPanel(null);pip()}}>صورة داخل صورة<PictureInPicture2/></button><button className="row" onClick={()=>setPanel('keys')}>اختصارات لوحة المفاتيح<Keyboard/></button></>}
 {panel==='image'&&<><label>السطوع {light}%<input type="range" dir="ltr" min="20" max="180" value={light} onChange={e=>setLight(+e.target.value)}/></label><label>التباين {contrast}%<input type="range" dir="ltr" min="20" max="180" value={contrast} onChange={e=>setContrast(+e.target.value)}/></label><div className="row">أبعاد الفيديو<select value={fit} onChange={e=>setFit(e.target.value as typeof fit)}><option value="contain">الأصلية</option><option value="cover">تكبير وقص</option><option value="fill">تمديد</option></select></div><button className="row active" onClick={()=>{setLight(100);setContrast(100);setFit('contain')}}>استعادة الإعدادات الأصلية</button></>}
 </section></div>}
 </div>
 <div className="tools grid grid-cols-2 md:grid-cols-4">{tools.map(({label,icon:Icon,color,fn})=><button key={label} onClick={fn}><span style={{color,background:color+'18'}}><Icon/></span>{label}<ChevronLeft className="arrow"/></button>)}</div>
 <section className="playlist"><div className="flex items-center"><ListVideo className="active"/><h2>قائمة التشغيل</h2><span className="count">{list.length}</span><div className="grow"/><button className={loop?'active':''} title="تكرار الفيديو" aria-pressed={loop} onClick={()=>setLoop(!loop)}><Repeat/></button><i/><button className="add" onClick={()=>{append.current=true;pick()}}><Plus/>إضافة فيديو</button></div>
 {!list.length?<button className="empty" onClick={pick}><Film/>قائمة التشغيل فارغة، أضف فيديو للبدء</button>:list.map((item,i)=><div className="row" key={item.url}><button className={'min-w-0 gap-3 '+(index===i?'active':'')} onClick={()=>{if(index===i)toggle();else setIndex(i)}}>{playing&&index===i?<Music2/>:<Play/>}<span className="truncate" dir="auto">{item.name}</span></button><button title="حذف من القائمة" onClick={()=>remove(i)}><Trash2/></button></div>)}
 </section></main></div>
}
function Switch({on}:{on:boolean}){return <span className={'switch '+(on?'on':'')}/>}
export default App