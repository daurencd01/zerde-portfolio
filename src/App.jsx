import { useEffect, useRef, useState } from 'react'
import { content } from './content'
import AmbientBackdrop from './AmbientBackdrop'
import HeroSpecimen from './HeroSpecimen'
import ScienceScene from './ScienceScene'
import './index.css'

const LANG_STORAGE_KEY = 'zerde-portfolio-lang'

function getInitialLanguage() {
  if (typeof window === 'undefined') return 'ru'
  const param = new URLSearchParams(window.location.search).get('lang')
  if (param === 'ru' || param === 'kz') return param
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY)
    if (saved === 'ru' || saved === 'kz') return saved
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return 'ru'
}

function LeafMark() {
  return (
    <svg viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <path d="M7 27C18 25 25 17 27 5 17 7 9 13 7 27Z" fill="currentColor" opacity=".18" />
      <path
        d="M7 27C18 25 25 17 27 5 17 7 9 13 7 27Zm0 0c7-8 12-12 19-17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Arrow() {
  return (
    <svg className="icon-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3 10h13m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ZoomIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M13.2 13.2 17 17M9 6.5v5M6.5 9h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#25D366" />
      <path
        d="M24 9.8C16.2 9.8 9.9 16 9.9 23.7c0 2.5.7 4.9 1.9 7L9.8 38l7.5-1.9c2 1.1 4.3 1.7 6.7 1.7 7.8 0 14.1-6.2 14.1-13.9S31.8 9.8 24 9.8Z"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M19.3 17.5c-.3-.7-.6-.7-.9-.7h-.8c-.3 0-.8.1-1.2.6-.4.5-1.6 1.5-1.6 3.7s1.6 4.3 1.8 4.6c.2.3 3.1 4.9 7.6 6.7 3.7 1.5 4.5 1.2 5.3 1.1.8-.1 2.6-1.1 3-2.1.4-1 .4-1.9.3-2.1-.1-.2-.4-.3-.9-.6l-3.1-1.5c-.4-.2-.8-.2-1.1.3l-1.2 1.4c-.2.3-.5.3-.9.1-.4-.2-1.8-.7-3.4-2.1-1.3-1.1-2.1-2.5-2.4-2.9-.2-.4 0-.7.2-.9l.8-.9c.2-.3.3-.5.5-.8.1-.3.1-.6-.1-.9l-1.3-3.2Z"
        fill="#FFFFFF"
      />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" />
      <path d="M10.5 34.5V20.2l5.8 4.3v10H12a1.5 1.5 0 0 1-1.5-1.5Z" fill="#4285F4" />
      <path d="M37.5 34.5V20.2l-5.8 4.3v10H36a1.5 1.5 0 0 0 1.5-1.5Z" fill="#34A853" />
      <path d="M31.7 16.4v8.1l5.8-4.3v-3.1c0-2.8-3.2-4.4-5.4-2.7l-.4.3Z" fill="#FBBC05" />
      <path d="M16.3 24.5v-8.1L24 22.2l7.7-5.8v8.1L24 30.3l-7.7-5.8Z" fill="#EA4335" />
      <path d="M10.5 17.1v3.1l5.8 4.3v-8.1l-.4-.3c-2.2-1.7-5.4-.1-5.4 2.7Z" fill="#C5221F" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="ig-brand-grad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#FDF497" />
          <stop offset="5%" stopColor="#FDF497" />
          <stop offset="45%" stopColor="#FD5949" />
          <stop offset="60%" stopColor="#D6249F" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#ig-brand-grad)" />
      <rect x="11" y="11" width="26" height="26" rx="7.5" stroke="#FFFFFF" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="6.2" stroke="#FFFFFF" strokeWidth="2.8" />
      <circle cx="31.8" cy="16.2" r="1.8" fill="#FFFFFF" />
    </svg>
  )
}

function App() {
  const [language, setLanguage] = useState(getInitialLanguage)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const [preferredLabMode, setPreferredLabMode] = useState(null)
  const [lightbox, setLightbox] = useState(null)
  const headerRef = useRef(null)
  const progressRef = useRef(null)
  const lastTriggerRef = useRef(null)
  const closeBtnRef = useRef(null)

  const t = content[language]

  useEffect(() => {
    document.documentElement.lang = language === 'kz' ? 'kk' : 'ru'
    document.title = `${t.name} — ${t.portfolio}`
    const description = document.querySelector('meta[name="description"]')
    if (description) description.content = `${t.name}. ${t.role}. ${t.practiceIntro}`
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language)
    } catch {
      // Ignore storage access errors.
    }
  }, [language, t])

  // Honor initial hash links cleanly
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return undefined
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  // Active nav link & hairline scroll-progress indicator
  useEffect(() => {
    const sections = [...document.querySelectorAll('main section[id]')]
    let frame = 0
    const update = () => {
      frame = 0
      const scrollTop = window.scrollY
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
      const ratio = Math.min(Math.max(scrollTop / maxScroll, 0), 1)
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`
      }
      const marker = scrollTop + Math.min(window.innerHeight * 0.34, 260)
      const current = sections.filter(section => section.getBoundingClientRect().top + scrollTop <= marker).at(-1)
      setActiveSection(current?.id in content.ru.nav ? current.id : '')
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  // Scroll-triggered reveals with motion-design stagger
  useEffect(() => {
    const nodes = [...document.querySelectorAll('[data-reveal]')]
    if (!nodes.length) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      nodes.forEach(node => node.classList.add('is-visible'))
      return undefined
    }
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    nodes.forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  // Close mobile menu on Escape or click outside header
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKeyDown = event => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const onPointerDown = event => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen])

  // Lightbox keyboard & focus restoration
  useEffect(() => {
    if (!lightbox) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()
    const onKeyDown = event => {
      if (event.key === 'Escape') setLightbox(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
      lastTriggerRef.current?.focus()
    }
  }, [lightbox])

  const openLightbox = (src, alt, caption, event) => {
    lastTriggerRef.current = event.currentTarget
    setLightbox({ src, alt, caption })
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">{t.skip}</a>

      <header className="site-header" ref={headerRef}>
        <div className="page-width header-inner">
          <a
            href="#home"
            className="brand"
            aria-label={`${t.name} — ${t.portfolio}`}
            onClick={() => setMenuOpen(false)}
          >
            <LeafMark />
            <span>{t.name}</span>
          </a>

          <nav
            id="site-nav"
            className={`site-nav ${menuOpen ? 'is-open' : ''}`}
            aria-label={language === 'ru' ? 'Главная навигация' : 'Негізгі навигация'}
          >
            {Object.entries(t.nav).map(([id, label], idx) => (
              <a
                key={id}
                href={`#${id}`}
                style={{ '--nav-i': idx }}
                className={activeSection === id ? 'is-active' : ''}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="header-controls">
            <div
              className="language-switch"
              role="group"
              aria-label={language === 'ru' ? 'Язык сайта' : 'Сайт тілі'}
              style={{ '--lang-index': language === 'kz' ? 1 : 0 }}
            >
              <span className="language-thumb" aria-hidden="true" />
              <button
                type="button"
                className={language === 'ru' ? 'selected' : ''}
                aria-pressed={language === 'ru'}
                onClick={() => { setLanguage('ru'); setMenuOpen(false) }}
              >
                RU
              </button>
              <button
                type="button"
                className={language === 'kz' ? 'selected' : ''}
                aria-pressed={language === 'kz'}
                onClick={() => { setLanguage('kz'); setMenuOpen(false) }}
              >
                KZ
              </button>
            </div>

            <button
              type="button"
              className={`menu-button ${menuOpen ? 'is-open' : ''}`}
              aria-label={menuOpen ? t.menuClose : t.menuOpen}
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              onClick={() => setMenuOpen(open => !open)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
        <div className="scroll-progress" ref={progressRef} aria-hidden="true" />
      </header>
      <div
        className={`nav-scrim ${menuOpen ? 'is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
      />

      <main id="main">
        <section id="home" className="hero-band">
          <AmbientBackdrop variant="hero" />
          <div className="hero page-width" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="hero-badge hero-enter" style={{ '--stagger': 0 }}>
                <span className="pulse-dot" aria-hidden="true" />
                <span>{t.heroBadge}</span>
              </div>

              <div className="hero-title-group">
                <h1 id="hero-title" className="hero-enter" style={{ '--stagger': 1 }}>{t.name}</h1>
                <p className="hero-role hero-enter" style={{ '--stagger': 2 }}>{t.role}</p>
              </div>
              <p className="hero-approach hero-enter" style={{ '--stagger': 3 }}>{t.approach}</p>

              <div className="hero-actions hero-enter" style={{ '--stagger': 4 }}>
                <a
                  href={language === 'ru' ? '/cv-zerde-kanat.pdf' : '/cv-zerde-kanat-kz.pdf'}
                  download
                  className="button button-solid"
                >
                  <span>{t.cv}</span>
                  <Arrow />
                </a>
                <a href="#contact" className="button button-outline">
                  <span>{t.write}</span>
                  <Arrow />
                </a>
              </div>

              <div className="hero-metrics hero-enter" style={{ '--stagger': 5 }}>
                {t.heroMetrics.map(metric => (
                  <div className="metric-tile" key={metric.label}>
                    <span>{metric.label}</span>
                    <strong>{metric.value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="hero-stage hero-enter" style={{ '--stagger': 2 }}>
              <figure className="hero-portrait-card">
                <span className="portrait-tag">{t.heroPortraitTag}</span>
                <div className="portrait-media">
                  <img
                    src="/profile.jpg"
                    alt={language === 'ru' ? 'Портрет Зерде Канат' : 'Зерде Қанаттың портреті'}
                  />
                </div>
              </figure>

              <HeroSpecimen
                labels={t.heroSpecimen}
                onOpenLab={mode => setPreferredLabMode(mode)}
              />
            </div>
          </div>
        </section>

        <section id="practice" className="section practice-section" aria-labelledby="practice-title">
          <div className="page-width">
            <div className="section-heading" data-reveal>
              <span className="section-index" aria-hidden="true">01 / 05</span>
              <h2 id="practice-title">{t.practiceTitle}</h2>
              <p>{t.practiceIntro}</p>
            </div>

            <div className="case-list">
              {t.cases.map((item, index) => (
                <article className={`case-study case-${index + 1}`} key={item.school} data-reveal style={{ '--reveal-delay': `${index * 90}ms` }}>
                  <figure className="case-image">
                    <button
                      type="button"
                      className="image-zoom-trigger"
                      aria-label={`${t.zoomHint}: ${item.school}`}
                      onClick={event => openLightbox(item.image, item.alt, `${item.school} — ${item.period}`, event)}
                    >
                      <img src={item.image} alt={item.alt} loading="lazy" />
                      <span className="case-image-number" aria-hidden="true">0{index + 1}</span>
                      <span className="zoom-badge" aria-hidden="true">
                        <ZoomIcon />
                        <span>{t.zoomHint}</span>
                      </span>
                    </button>
                  </figure>

                  <div className="case-content">
                    <div className="case-meta">
                      <span>{item.kind}</span>
                      <time>{item.period}</time>
                    </div>
                    <h3>{item.school}</h3>
                    <p className="case-summary">{item.summary}</p>
                    <div className="case-detail">
                      <h4>{t.work}</h4>
                      <ul>
                        {item.actions.map(action => (
                          <li key={action}>{action}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="case-result">
                      <span>{t.outcome}</span>
                      <p>{item.result}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="approach" className="section approach-section" aria-labelledby="approach-title">
          <AmbientBackdrop variant="dark" />
          <div className="page-width approach-layout" data-reveal>
            <div className="approach-mark" aria-hidden="true">
              <LeafMark />
            </div>
            <div>
              <h2 id="approach-title">{t.aboutTitle}</h2>
              <p>{t.about}</p>
            </div>
          </div>
        </section>

        <section id="science" className="section science-section" aria-labelledby="science-title">
          <div className="page-width">
            <ScienceScene labels={t} preferredMode={preferredLabMode} />
          </div>
        </section>

        <section id="education" className="section education-section" aria-labelledby="education-title">
          <div className="page-width">
            <div className="section-heading" data-reveal>
              <span className="section-index" aria-hidden="true">03 / 05</span>
              <h2 id="education-title">{t.educationTitle}</h2>
              <p>{t.educationIntro}</p>
            </div>

            <div className="education-card" data-reveal>
              <div className="education-logo">
                <img src="/shakarim-logo.png" alt="" loading="lazy" />
              </div>
              <div className="education-info">
                <h3>{t.university}</h3>
                <p>{t.programCode} · {t.degree} · {t.major}</p>
                <time>{t.studyPeriod}</time>
              </div>
              <div className="education-gpa">
                <span>{t.gpa}</span>
                <strong>3.12 <small>/ 4.0</small></strong>
              </div>
            </div>
          </div>
        </section>

        <section id="skills" className="section skills-section" aria-labelledby="skills-title">
          <div className="page-width">
            <div className="section-heading" data-reveal>
              <span className="section-index" aria-hidden="true">04 / 05</span>
              <h2 id="skills-title">{t.skillsTitle}</h2>
              <p>{t.skillsIntro}</p>
            </div>

            <div className="skills-list">
              {t.skills.map((skill, index) => (
                <article
                  className="skill-row"
                  key={skill.title}
                  data-reveal
                  style={{ '--reveal-delay': `${index * 65}ms` }}
                >
                  <span className="skill-count">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{skill.title}</h3>
                  <p>{skill.detail}</p>
                </article>
              ))}
            </div>

            <div className="languages" data-reveal>
              <h3>{t.languagesTitle}</h3>
              <div className="language-grid">
                {t.languages.map(([name, level]) => (
                  <div className="language-tile" key={name}>
                    <strong>{name}</strong>
                    <span>{level}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="certificates" className="section certificate-section" aria-labelledby="certificate-title">
          <div className="page-width certificate-layout">
            <div data-reveal>
              <span className="section-index" aria-hidden="true">05 / 05</span>
              <h2 id="certificate-title">{t.certificateTitle}</h2>
              <h3>{t.certificateName}</h3>
              <p>{t.certificateText}</p>
              <div className="certificate-actions">
                <a href="/certificates/turkish-b1.pdf" target="_blank" rel="noopener noreferrer">
                  {t.openCertificate}
                  <Arrow />
                </a>
                <a href="/certificates/turkish-b1.pdf" download>
                  {t.downloadCertificate}
                  <Arrow />
                </a>
              </div>
            </div>

            <div className="certificate-preview" data-reveal>
              <button
                type="button"
                className="image-zoom-trigger certificate-zoom"
                aria-label={`${t.zoomHint}: ${t.certificateName}`}
                onClick={event =>
                  openLightbox(
                    '/certificates/turkish-b1-preview.webp',
                    language === 'ru'
                      ? 'Сертификат Зерде Канат по турецкому языку уровня B1'
                      : 'Зерде Қанаттың түрік тілі B1 деңгейіндегі сертификаты',
                    t.certificateName,
                    event,
                  )
                }
              >
                <img
                  src="/certificates/turkish-b1-preview.webp"
                  alt={
                    language === 'ru'
                      ? 'Сертификат Зерде Канат по турецкому языку уровня B1'
                      : 'Зерде Қанаттың түрік тілі B1 деңгейіндегі сертификаты'
                  }
                  loading="lazy"
                />
                <span className="zoom-badge" aria-hidden="true">
                  <ZoomIcon />
                  <span>{t.zoomHint}</span>
                </span>
              </button>
            </div>
          </div>
        </section>

        <section id="contact" className="section contact-section" aria-labelledby="contact-title">
          <AmbientBackdrop variant="dark" />
          <div className="page-width contact-layout" data-reveal>
            <div>
              <h2 id="contact-title">{t.contactTitle}</h2>
              <p>{t.contactText}</p>
            </div>
            <div className="contact-links">
              <a
                className="contact-tile contact-tile-whatsapp"
                href="https://wa.me/77078287473"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.whatsapp}
              >
                <span className="contact-icon-badge" aria-hidden="true">
                  <WhatsAppIcon />
                </span>
                <strong>WhatsApp</strong>
                <span>+7 707 828 7473</span>
              </a>
              <a
                className="contact-tile contact-tile-email"
                href="mailto:asoltankazy@gmail.com"
                aria-label={t.email}
              >
                <span className="contact-icon-badge" aria-hidden="true">
                  <MailIcon />
                </span>
                <strong>Email</strong>
                <span>asoltankazy@gmail.com</span>
              </a>
              <a
                className="contact-tile contact-tile-instagram"
                href="https://instagram.com/_zerdekanat_"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.instagram}
              >
                <span className="contact-icon-badge" aria-hidden="true">
                  <InstagramIcon />
                </span>
                <strong>Instagram</strong>
                <span>@_zerdekanat_</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="page-width">
          <span>© {new Date().getFullYear()} {t.name}. {t.footer}</span>
          <a href="#home">{t.name} ↑</a>
        </div>
      </footer>

      {lightbox && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.caption}
          onClick={() => setLightbox(null)}
        >
          <div className="lightbox-dialog" onClick={event => event.stopPropagation()}>
            <div className="lightbox-header">
              <span>{lightbox.caption}</span>
              <button
                ref={closeBtnRef}
                type="button"
                className="lightbox-close"
                aria-label={t.closeLightbox}
                onClick={() => setLightbox(null)}
              >
                <CloseIcon />
                <span>{t.closeLightbox}</span>
              </button>
            </div>
            <div className="lightbox-body">
              <img src={lightbox.src} alt={lightbox.alt} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
