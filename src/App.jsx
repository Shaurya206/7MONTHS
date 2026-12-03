import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Music2, Volume2, LockKeyhole, ArrowDown, X } from 'lucide-react'
import SplitText from './components/SplitText.jsx'
import { anniversary as config } from './config/anniversary.js'

const HeartMark = ({ className = '' }) => <Heart className={className} fill="currentColor" strokeWidth={1.2} />

function makeSpark(event) {
  const target = event.target.closest('button, a, .spark-target')
  if (!target) return
  const rect = target.getBoundingClientRect()
  const spark = document.createElement('span')
  spark.className = 'click-spark'
  spark.textContent = ['♥', '♡', '✦'][Math.floor(Math.random() * 3)]
  spark.style.left = `${event.clientX - rect.left}px`
  spark.style.top = `${event.clientY - rect.top}px`
  target.appendChild(spark)
  window.setTimeout(() => spark.remove(), 780)
}

function useAnniversaryCounter() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer) }, [])
  const total = Math.max(0, Math.floor((now - new Date(config.startDate).getTime()) / 1000))
  return { days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24, minutes: Math.floor(total / 60) % 60, seconds: total % 60 }
}

function AmbientMusic({ enabled }) {
  const audioRef = useRef(null)
  const timers = useRef([])
  const [playing, setPlaying] = useState(false)
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; audioRef.current?.close(); audioRef.current = null; setPlaying(false) }
  const play = async () => {
    if (playing) { stop(); return }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    audioRef.current = ctx
    await ctx.resume()
    setPlaying(true)
    const { chords, melody, tempoBpm, delaySeconds, delayFeedback, mix } = config.music
    const dry = ctx.createGain()
    const delay = ctx.createDelay(1.2)
    const feedback = ctx.createGain()
    const wet = ctx.createGain()
    const output = ctx.createGain()
    dry.gain.value = 0.82
    delay.delayTime.value = delaySeconds
    feedback.gain.value = delayFeedback
    wet.gain.value = 0.2
    output.gain.value = mix
    dry.connect(output)
    delay.connect(feedback)
    feedback.connect(delay)
    delay.connect(wet)
    wet.connect(output)
    output.connect(ctx.destination)

    const playTone = (midi, waveform, volume, duration) => {
      const oscillator = ctx.createOscillator()
      const envelope = ctx.createGain()
      const startAt = ctx.currentTime
      oscillator.type = waveform
      oscillator.frequency.value = 440 * (2 ** ((midi - 69) / 12))
      envelope.gain.setValueAtTime(0.0001, startAt)
      envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.04)
      envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
      oscillator.connect(envelope)
      envelope.connect(dry)
      envelope.connect(delay)
      oscillator.start(startAt)
      oscillator.stop(startAt + duration + 0.02)
    }

    let beat = 0
    const playBeat = () => {
      if (!audioRef.current || audioRef.current !== ctx) return
      const chord = chords[Math.floor(beat / 4) % chords.length]
      if (beat % 4 === 0) {
        chord.forEach(note => playTone(note, 'sine', 0.008, 3.1))
        playTone(chord[0] - 12, 'triangle', 0.026, 1.7)
      }
      playTone(chord[beat % chord.length], 'triangle', 0.024, 0.7)
      playTone(melody[beat % melody.length], 'sine', 0.026, 0.82)
      beat++
      timers.current.push(window.setTimeout(playBeat, 60000 / tempoBpm))
    }
    playBeat()
  }
  useEffect(() => () => { timers.current.forEach(clearTimeout); audioRef.current?.close() }, [])
  if (!enabled) return null
  return <button className="music-toggle" onClick={play} aria-label={playing ? config.copy.pauseMusic : config.copy.playMusic} title={config.music.title}>{playing ? <Volume2 size={17} /> : <Music2 size={17} />}<span>{playing ? config.copy.pauseMusic : config.copy.playMusic}</span></button>
}

function Entry({ onOpen }) {
  return <motion.div className="entry-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.8 }}>
    <div className="entry-glow" />
    <motion.div className="entry-note" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 0.7 }}>
      <p className="eyebrow">{config.copy.entryKicker}</p>
      <h1>{config.copy.entryTitlePrefix} <em>{config.names.partnerNickname}</em></h1>
      <p>{config.copy.entryLine}</p>
      <button className="entry-heart" onClick={onOpen} aria-label={config.copy.entryOpen}><HeartMark /><span className="heart-halo" /><span className="heart-halo halo-two" /></button>
      <span className="entry-hint">{config.copy.entryHint}</span>
    </motion.div>
    <div className="entry-bottom">{config.names.from} <span>♥</span> {config.names.to}</div>
  </motion.div>
}

function LockScreen({ onUnlock }) {
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const submit = (event) => {
    event.preventDefault()
    if (code.replace(/\D/g, '') === config.lockCode) { setUnlocked(true); window.setTimeout(onUnlock, 750) }
    else { setWrong(true); setCode(''); window.setTimeout(() => setWrong(false), 900) }
  }
  return <motion.div className="lock-screen" initial={{ opacity: 0 }} animate={{ opacity: unlocked ? 0 : 1 }} transition={{ duration: 0.65 }}>
    <div className={`lock-card ${wrong ? 'shake' : ''}`}>
      <motion.div className="lock-icon" animate={wrong ? { rotate: [-8, 8, -6, 0] } : { y: [0, -4, 0] }} transition={{ duration: wrong ? 0.36 : 2.4, repeat: wrong ? 0 : Infinity }}><LockKeyhole size={24} /></motion.div>
      <p className="eyebrow">{config.copy.lockKicker}</p>
      <h2>{config.copy.lockTitle}</h2>
      <p className="muted">{config.copy.lockPrompt} <em>{config.copy.lockEmphasis}</em> ✧</p>
      <form onSubmit={submit}>
        <label className="sr-only" htmlFor="date-code">{config.copy.lockAria}</label>
        <input id="date-code" inputMode="numeric" autoComplete="off" maxLength={8} placeholder={config.copy.lockPlaceholder} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
        <button className="primary-button" type="submit">{config.copy.lockSubmit} <HeartMark /></button>
      </form>
      <p className={`hint ${wrong ? 'hint-wrong' : ''}`}>{wrong ? config.copy.lockWrong : config.copy.lockHint}</p>
    </div>
  </motion.div>
}

function FloatingHearts() {
  return <div className="float-field" aria-hidden="true">{Array.from({ length: 13 }, (_, i) => <span key={i} style={{ '--i': i, '--left': `${(i * 29 + 7) % 100}%`, '--size': `${10 + (i * 7) % 20}px` }}>♥</span>)}</div>
}

function Counter() {
  const time = useAnniversaryCounter()
  return <section className="counter-section section-pad" id="counter"><p className="eyebrow">{config.copy.counterEyebrow}</p><h2>{config.copy.counterTitle}</h2><div className="counter-grid">{Object.entries(time).map(([unit, value]) => <div className="counter-cell" key={unit}><strong>{String(value).padStart(2, '0')}</strong><span>{config.copy.counterUnits[unit]}</span></div>)}</div><p className="counter-foot">{config.copy.counterFoot} <HeartMark /></p></section>
}

function PhotoMemory({ photo, index, onOpenPhoto }) {
  const rowRef = useRef(null)
  const [preloaded, setPreloaded] = useState(false)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!rowRef.current) return
    const node = rowRef.current
    const image = node.querySelector('img')
    const preloadObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setPreloaded(true)
        if (image) image.loading = 'eager'
        preloadObserver.disconnect()
      }
    }, { rootMargin: '550px 0px', threshold: 0 })
    const revealObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true)
        revealObserver.disconnect()
      }
    }, { rootMargin: '0px', threshold: 0.08 })
    preloadObserver.observe(node)
    revealObserver.observe(node)
    return () => { preloadObserver.disconnect(); revealObserver.disconnect() }
  }, [])
  return <article className={`memory-row layout-${photo.layout}`} ref={rowRef}>
    <motion.button type="button" className={`photo-frame ${visible ? `is-visible anim-${photo.animation}` : 'is-waiting'}`} onClick={() => onOpenPhoto(index)} aria-label={`${config.copy.photoOpen} ${index + 1}`}>
      <img src={photo.src} alt={photo.alt} decoding="async" loading={preloaded ? 'eager' : 'lazy'} />
      <span className="photo-number">{String(index + 1).padStart(2, '0')} <i> / {String(config.photos.length).padStart(2, '0')}</i></span>
      <span className="photo-sparkle">✦</span>
    </motion.button>
    <div className={`memory-note note-${index % 4}`}>
      <p className="memory-note-eyebrow"><span>✦</span> {config.copy.memoryNoteEyebrow}</p>
      <HeartMark className="memory-note-heart" />
      <textarea className="caption-input" rows="3" defaultValue={photo.caption} aria-label={`${config.copy.captionAria} ${index + 1}`} />
      <span className="memory-note-footer">{config.copy.memoryNoteFooter}</span>
    </div>
  </article>
}

function PhotoJourney({ onOpenPhoto }) {
  return <section className="journey section-pad" id="memories"><div className="section-heading"><p className="eyebrow">{config.copy.journeyEyebrow}</p><h2>{config.copy.journeyTitle} <em>{config.copy.journeyEmphasis}</em></h2><p>{config.copy.journeyDescription}</p></div>
    <div className="journey-list">{config.photos.map((photo, index) => <PhotoMemory photo={photo} index={index} onOpenPhoto={onOpenPhoto} key={photo.filename} />)}</div>
  </section>
}

function Gallery({ onOpenPhoto }) {
  return <section className="gallery-section section-pad" id="gallery"><div className="section-heading"><p className="eyebrow">{config.copy.galleryEyebrow}</p><h2>{config.copy.galleryTitle} <em>{config.copy.galleryEmphasis}</em></h2><p>{config.copy.galleryDescription}</p></div><div className="masonry">{config.photos.map((photo, index) => <button className="masonry-photo" onClick={() => onOpenPhoto(index)} key={photo.filename} aria-label={`${config.copy.galleryOpen} ${index + 1}`}><img src={photo.src} loading="lazy" decoding="async" alt={photo.alt} /><span>♡</span></button>)}</div></section>
}

function Reasons() {
  const [flipped, setFlipped] = useState(new Set())
  const toggle = index => setFlipped(old => { const next = new Set(old); next.has(index) ? next.delete(index) : next.add(index); return next })
  return <section className="reasons-section section-pad" id="reasons"><div className="section-heading"><p className="eyebrow">{config.copy.reasonsEyebrow}</p><h2>{config.copy.reasonsTitle} <em>{config.copy.reasonsEmphasis}</em></h2><p>{config.copy.reasonsDescription}</p></div><div className="reason-grid">{config.reasons.map((item, index) => <button className={`reason-card ${flipped.has(index) ? 'flipped' : ''}`} key={item.front} onClick={() => toggle(index)} aria-label={`${config.copy.reasonOpen} ${index + 1}`}><span className="reason-inner"><span className="reason-front"><i>{String(index + 1).padStart(2, '0')}</i><strong>{item.front}</strong><HeartMark /></span><span className="reason-back"><HeartMark /><strong>{item.back}</strong></span></span></button>)}</div></section>
}

function Promises() {
  return <section className="promises-section section-pad" id="promises">
    <div className="section-heading"><p className="eyebrow">{config.copy.promisesEyebrow}</p><h2>{config.copy.promisesTitle} <em>{config.copy.promisesEmphasis}</em></h2><p>{config.copy.promisesDescription}</p></div>
    <div className="promise-list">{config.promises.map((promise, index) => <article className={`promise-card promise-${index % 3}`} key={promise}><span className="promise-number">{String(index + 1).padStart(2, '0')}</span><p>{promise}</p><HeartMark /></article>)}</div>
    <p className="promise-signoff">{config.copy.promiseSignoff}</p>
  </section>
}

function LoveLetter() {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  useEffect(() => { if (!open) return; let index = 0; const timer = window.setInterval(() => { index++; setTyped(config.letter.slice(0, index)); if (index >= config.letter.length) window.clearInterval(timer) }, 32); return () => window.clearInterval(timer) }, [open])
  return <section className="letter-section section-pad" id="letter"><div className="section-heading"><p className="eyebrow">{config.copy.letterEyebrow}</p><h2>{config.copy.letterTitle} <em>{config.copy.letterEmphasis}</em></h2><p>{config.copy.letterDescription}</p></div><div className={`letter-stage ${open ? 'letter-open' : ''}`}>
    <button className="envelope" onClick={() => setOpen(true)} aria-label={config.copy.letterOpen}><span className="envelope-back" /><span className="envelope-front" /><span className="envelope-flap" /><span className="wax-seal"><HeartMark /></span></button>
    {open && <motion.div className="opened-letter" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} aria-live="polite"><span className="typed-letter">{typed}{typed.length < config.letter.length && <i className="typing-caret">▍</i>}</span></motion.div>}
    {!open && <span className="envelope-hint">{config.copy.letterHint}</span>}
  </div></section>
}

function Finale() {
  const [yes, setYes] = useState(false)
  const [noPosition, setNoPosition] = useState({ x: 0, y: 0 })
  const [noTries, setNoTries] = useState(0)
  const moveNo = () => { setNoPosition({ x: Math.round((Math.random() - 0.5) * 170), y: Math.round((Math.random() - 0.5) * 110) }); setNoTries(value => value + 1) }
  return <section className="finale-section section-pad" id="forever"><div className="finale-glow" /><p className="eyebrow">{config.copy.finaleEyebrow}</p><HeartMark className="finale-heart" /><h2>{yes ? config.copy.finaleAfterYes : config.finale}</h2><p>{yes ? config.copy.finaleAfterYesText : config.copy.finaleLead}</p><div className="finale-actions"><button className={`yes-button ${yes ? 'yes-celebrate' : ''}`} onClick={() => setYes(true)}>{yes ? config.copy.yesAgain : config.copy.yesButton} {yes && <span className="confetti" aria-hidden="true">✨💗✨</span>}</button>{!yes && <motion.button className="no-button" animate={{ x: noPosition.x, y: noPosition.y }} onMouseEnter={moveNo} onTouchStart={moveNo} onClick={moveNo}>{noTries > 1 ? config.copy.noRunaway : config.copy.noButton}</motion.button>}</div><p className="signature">{config.copy.signatureLead} <em>{config.names.from}</em> <HeartMark /></p><footer className="site-footer">{config.copy.footer} <span>♥</span></footer></section>
}

function PhotoLightbox({ index, onClose, onMove }) {
  if (index === null) return null
  const photo = config.photos[index]
  return <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}><button className="lightbox-close" onClick={onClose} aria-label={config.copy.closePhoto}><X /></button><button className="lightbox-arrow prev" onClick={event => { event.stopPropagation(); onMove((index - 1 + config.photos.length) % config.photos.length) }} aria-label={config.copy.previousPhoto}>‹</button><motion.figure key={photo.filename} initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={event => event.stopPropagation()}><img src={photo.src} alt={photo.alt} /><figcaption>{photo.caption || `${config.copy.photoCount} ${String(index + 1).padStart(2, '0')}`} <i>{index + 1} / {config.photos.length}</i></figcaption></motion.figure><button className="lightbox-arrow next" onClick={event => { event.stopPropagation(); onMove((index + 1) % config.photos.length) }} aria-label={config.copy.nextPhoto}>›</button></motion.div>
}

function ScrollHeart() {
  const [progress, setProgress] = useState(0)
  useEffect(() => { const update = () => { const max = document.documentElement.scrollHeight - window.innerHeight; setProgress(max > 0 ? window.scrollY / max : 0) }; window.addEventListener('scroll', update, { passive: true }); update(); return () => window.removeEventListener('scroll', update) }, [])
  return <a className="scroll-heart" href="#top" aria-label={`${config.copy.scrollProgress} ${Math.round(progress * 100)} percent`}><svg viewBox="0 0 32 32"><path d="M16 27S3 19 3 10.5A6.5 6.5 0 0 1 16 9a6.5 6.5 0 0 1 13 1.5C29 19 16 27 16 27Z" /><path className="progress-heart" pathLength="100" style={{ strokeDasharray: `${progress * 100} 100` }} d="M16 27S3 19 3 10.5A6.5 6.5 0 0 1 16 9a6.5 6.5 0 0 1 13 1.5C29 19 16 27 16 27Z" /></svg></a>
}

export default function App() {
  const [stage, setStage] = useState('entry')
  const [photoIndex, setPhotoIndex] = useState(null)
  useEffect(() => { const handle = event => makeSpark(event); document.addEventListener('click', handle); return () => document.removeEventListener('click', handle) }, [])
  useEffect(() => { if (stage === 'site') window.scrollTo({ top: 0, behavior: 'smooth' }) }, [stage])
  return <>
    <AnimatePresence mode="wait">{stage === 'entry' && <Entry key="entry" onOpen={() => setStage('lock')} />}{stage === 'lock' && <LockScreen key="lock" onUnlock={() => setStage('site')} />}</AnimatePresence>
    {stage === 'site' && <motion.main id="top" className="site-shell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
      <header className="topbar"><a href="#top" className="wordmark">{config.copy.brandMark} <HeartMark /> {config.names.to.slice(0, 1)}</a><nav><a href="#memories">{config.copy.topMemories}</a><a href="#letter">{config.copy.topLetter}</a></nav><span className="topbar-date">{config.copy.dateLabel}</span></header>
      <section className="hero"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><FloatingHearts /><div className="hero-content"><span className="hero-kicker"><span /> {config.copy.heroKicker} <span /></span><p className="hero-to">{config.copy.heroIntro}</p><h1><SplitText text={config.names.to} tag="span" className="hero-name" delay={75} splitType="chars" effect="rise" trigger="load" /></h1><div className="hero-title">{config.heading}</div><p className="hero-subtitle">{config.subtitle}</p><a className="hero-cta" href="#memories">{config.copy.heroCta} <ArrowDown size={16} /></a></div><div className="hero-bottom"><span>{config.names.from.toUpperCase()} <HeartMark /> {config.names.to.toUpperCase()}</span><span>{config.copy.scrollPrompt}</span></div></section>
      <Counter />
      <PhotoJourney onOpenPhoto={setPhotoIndex} />
      <Gallery onOpenPhoto={setPhotoIndex} />
      <Reasons />
      <Promises />
      <LoveLetter />
      <Finale />
      <AmbientMusic enabled />
      <ScrollHeart />
      <AnimatePresence><PhotoLightbox index={photoIndex} onClose={() => setPhotoIndex(null)} onMove={setPhotoIndex} /></AnimatePresence>
    </motion.main>}
  </>
}
