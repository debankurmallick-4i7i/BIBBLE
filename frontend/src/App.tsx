import { useState, useEffect, useRef, type FormEvent } from 'react'

import {
  Feather,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  BookOpen,
  PenLine,
  X,
  UserRound,
  LogOut,
  Save,
} from 'lucide-react'

import {
  loginUser,
  registerUser,
  getMyProfile,
  updateMyProfile,
  requestPasswordReset,
  completePasswordReset,
  getProjects,
} from './services/api'

import type {
  Project,
  UserProfile,
} from './services/api'

import Dashboard from './pages/Dashboard'
import AIWorkspace from './pages/AIWorkspace'
import MyProjects from './pages/MyProjects'
import Templates from './pages/Templates'

import './App.css'


import BibbleMuse from './components/BibbleMuse'
import MiniMuse from './components/MiniMuse'
import LiveDateTime from './components/LiveDateTime'
import { CommandMenu } from './components/CommandMenu'
import { ToastProvider } from './components/Toast'


type AppView =
  | 'dashboard'
  | 'workspace'
  | 'projects'
  | 'project-workspace'
  | 'templates'

const INACTIVITY_LIMIT = 36 * 60 * 60 * 1000

const LAST_ACTIVITY_KEY = 'bibble_last_activity'
const ACCESS_TOKEN_KEY = 'bibble_access_token'
const REFRESH_TOKEN_KEY = 'bibble_refresh_token'

interface PasswordRecoverySession {
  accessToken: string
  refreshToken: string
}

function readPasswordRecoverySession(): PasswordRecoverySession | null {
  const fragment = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const recoveryType = fragment.get('type') || query.get('type')
  const accessToken =
    fragment.get('access_token') || query.get('access_token')
  const refreshToken =
    fragment.get('refresh_token') || query.get('refresh_token')

  if (
    recoveryType !== 'recovery' ||
    !accessToken ||
    !refreshToken
  ) {
    return null
  }

  return { accessToken, refreshToken }
}

function clearPasswordRecoveryUrl() {
  const url = new URL(window.location.href)
  url.hash = ''
  url.searchParams.delete('password-reset')
  window.history.replaceState(null, '', `${url.pathname}${url.search}`)
}

function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(LAST_ACTIVITY_KEY)

  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
}

function restoreSession(): boolean {
  const token =
    localStorage.getItem(ACCESS_TOKEN_KEY) ||
    sessionStorage.getItem(ACCESS_TOKEN_KEY)

  if (!token) {
    clearSession()
    return false
  }

  const lastActivity = Number(
    localStorage.getItem(LAST_ACTIVITY_KEY) || 0
  )

  if (!lastActivity) {
    localStorage.setItem(
      LAST_ACTIVITY_KEY,
      String(Date.now())
    )
  } else if (
    Date.now() - lastActivity >= INACTIVITY_LIMIT
  ) {
    clearSession()
    return false
  }

  localStorage.setItem(ACCESS_TOKEN_KEY, token)

  const refreshToken =
    localStorage.getItem(REFRESH_TOKEN_KEY) ||
    sessionStorage.getItem(REFRESH_TOKEN_KEY)

  if (refreshToken) {
    localStorage.setItem(
      REFRESH_TOKEN_KEY,
      refreshToken
    )
  }

  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)

  return true
}

function App() {
  const [mode, setMode] = useState<'login' | 'register'>('login')

  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [isPasswordResetLink, setIsPasswordResetLink] = useState(
    () =>
      new URLSearchParams(window.location.search).get('password-reset') === '1'
  )
  const [recoverySession, setRecoverySession] =
    useState<PasswordRecoverySession | null>(readPasswordRecoverySession)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')

const [museMood, setMuseMood] = useState<
  | 'idle'
  | 'email'
  | 'password'
  | 'error'
  | 'success'
  | 'sneaking'
  | 'caught'
  | 'innocent'
  | 'suspicious'
>('idle')



  const [isAuthenticated, setIsAuthenticated] =
    useState(restoreSession)

  const [currentView, setCurrentView] =
    useState<AppView>('dashboard')

  const [initialPrompt, setInitialPrompt] = useState('')

  const [selectedProject, setSelectedProject] =
    useState<Project | null>(null)

  const [commandMenuOpen, setCommandMenuOpen] = useState(false)
  const [commandProjects, setCommandProjects] = useState<Project[]>([])

  // Real authenticated user profile.
  const [profile, setProfile] =
    useState<UserProfile | null>(null)

  const [isProfileLoading, setIsProfileLoading] =
    useState(false)

  const [isProfileEditorOpen, setIsProfileEditorOpen] =
    useState(false)

  const [profileName, setProfileName] = useState('')
  const [profileNotice, setProfileNotice] = useState('')
  const [isSavingProfile, setIsSavingProfile] =
    useState(false)

  const isRegister = mode === 'register'
  const isPasswordRecovery = Boolean(
    recoverySession || isPasswordResetLink
  )

  // Bibble's password-reaction timer.
const innocentTimer = useRef<number | null>(null)

function clearInnocentTimer() {
  if (innocentTimer.current !== null) {
    window.clearTimeout(innocentTimer.current)
    innocentTimer.current = null
  }
}

// Reveal / hide password reactions.
function togglePasswordVisibility() {
  const revealing = !showPassword


  setShowPassword(revealing)
  clearInnocentTimer()


  if (revealing) {
    // She takes a tiny peek when the password is revealed.
    setMuseMood('sneaking')

    innocentTimer.current = window.setTimeout(() => {
      setMuseMood('innocent')
      innocentTimer.current = null
    }, 1300)
  } else {
    // Caught pretending not to have watched.
    setMuseMood('caught')


    innocentTimer.current = window.setTimeout(() => {
      setMuseMood('password')
      innocentTimer.current = null
    }, 1200)
  }
}


// Clean up the timer if the component unmounts.
useEffect(() => {
  return () => clearInnocentTimer()
}, [])

  useEffect(() => {
    const handleSessionExpired = () => {
      clearSession()
      setIsAuthenticated(false)
      setProfile(null)
      setCurrentView('dashboard')
      setInitialPrompt('')
      setSelectedProject(null)
      setNotice('Your session expired. Please log in again.')
    }

    window.addEventListener('bibble:session-expired', handleSessionExpired)
    return () => {
      window.removeEventListener(
        'bibble:session-expired',
        handleSessionExpired
      )
    }
  }, [])


  // Load the real profile whenever an authenticated session is available.
  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    let cancelled = false

    async function loadProfile() {
      setIsProfileLoading(true)

      try {
        const userProfile = await getMyProfile()

        if (!cancelled) {
          setProfile(userProfile)
          setProfileName(userProfile.display_name)
        }
      } catch (error) {
        if (!cancelled) {
          clearSession()
          setIsAuthenticated(false)
          setProfile(null)
          setNotice(
            error instanceof Error
              ? error.message
              : 'Your session is invalid. Please log in again.'
          )
        }
      } finally {
        if (!cancelled) {
          setIsProfileLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  // Monitor activity and automatically log out after 36 hours.
  useEffect(() => {
    if (!isAuthenticated) return

    let lastSavedAt = 0

    const updateActivity = () => {
      const now = Date.now()

      if (now - lastSavedAt < 15000) return

      localStorage.setItem(
        LAST_ACTIVITY_KEY,
        String(now)
      )

      lastSavedAt = now
    }

    const checkInactivity = () => {
      const lastActivity = Number(
        localStorage.getItem(LAST_ACTIVITY_KEY) || 0
      )

      if (
        !lastActivity ||
        Date.now() - lastActivity >= INACTIVITY_LIMIT
      ) {
        clearSession()
        setIsAuthenticated(false)
        setProfile(null)
        setCurrentView('dashboard')
        setInitialPrompt('')
        setSelectedProject(null)
        setNotice(
          'Your session expired due to inactivity. Please log in again.'
        )
      }
    }

    const activityEvents = [
      'click',
      'keydown',
      'mousemove',
      'scroll',
      'touchstart',
    ]

    activityEvents.forEach((event) => {
      window.addEventListener(event, updateActivity)
    })

    const inactivityTimer = window.setInterval(
      checkInactivity,
      60 * 1000
    )

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, updateActivity)
      })

      window.clearInterval(inactivityTimer)
    }
  }, [isAuthenticated])

  // Login and registration.
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    setNotice('')
    setIsSubmitting(true)

    try {
      if (isRegister) {
        const response = await registerUser(
          email,
          password,
          name
        )

        setNotice(response.message)
        setPassword('')
      } else {
        const response = await loginUser(
          email,
          password
        )

        if (!response.access_token) {
          throw new Error(
            'Login succeeded but no access token was received.'
          )
        }

        localStorage.setItem(
          ACCESS_TOKEN_KEY,
          response.access_token
        )

        if (response.refresh_token) {
          localStorage.setItem(
            REFRESH_TOKEN_KEY,
            response.refresh_token
          )
        }

        localStorage.setItem(
          LAST_ACTIVITY_KEY,
          String(Date.now())
        )

        setCurrentView('dashboard')
        setInitialPrompt('')
        setSelectedProject(null)
        setNotice('')
        setIsAuthenticated(true)
      }
} catch (error) {
  setMuseMood(isRegister ? 'error' : 'suspicious')

  setNotice(
    error instanceof Error
      ? error.message
      : 'Something went wrong. Please try again.'
  )
}
    finally {
      setIsSubmitting(false)
    }
  }

function changeMode(
  nextMode: 'login' | 'register'
) {
  clearInnocentTimer()
  setMode(nextMode)
  setIsForgotPassword(false)
  setNotice('')
  setPassword('')
  setShowPassword(false)
  setMuseMood('idle')
}

async function handleForgotPasswordSubmit(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault()
  setNotice('')
  setIsSubmitting(true)

  try {
    const response = await requestPasswordReset(email)
    setNotice(response.message)
  } catch (error) {
    setNotice(
      error instanceof Error
        ? error.message
        : 'Unable to request a password reset right now.'
    )
  } finally {
    setIsSubmitting(false)
  }
}

async function handlePasswordResetSubmit(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault()
  setNotice('')

  if (!recoverySession) {
    setNotice('This password reset link is invalid or expired.')
    return
  }

  if (newPassword !== confirmNewPassword) {
    setNotice('Your passwords do not match.')
    return
  }

  setIsSubmitting(true)
  try {
    const response = await completePasswordReset(
      recoverySession.accessToken,
      recoverySession.refreshToken,
      newPassword
    )
    clearSession()
    clearPasswordRecoveryUrl()
    setRecoverySession(null)
    setIsPasswordResetLink(false)
    setIsForgotPassword(false)
    setIsAuthenticated(false)
    setProfile(null)
    setPassword('')
    setNewPassword('')
    setConfirmNewPassword('')
    setMode('login')
    setNotice(`${response.message} Please log in with your new password.`)
  } catch (error) {
    setNotice(
      error instanceof Error
        ? error.message
        : 'Unable to update your password. Request a new reset link.'
    )
  } finally {
    setIsSubmitting(false)
  }
}

  // Global Ctrl+K / Cmd+K command menu shortcut.
  useEffect(() => {
    if (!isAuthenticated || isPasswordRecovery) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandMenuOpen((open) => !open)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isAuthenticated, isPasswordRecovery])

  // Refresh projects when command menu opens.
  useEffect(() => {
    if (!commandMenuOpen || !isAuthenticated) return
    let cancelled = false
    getProjects()
      .then((list) => {
        if (!cancelled) setCommandProjects(list)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [commandMenuOpen, isAuthenticated])

  // Browser Back / Forward support for app views.
  useEffect(() => {
    if (!isAuthenticated || isPasswordRecovery) return

    const currentState = window.history.state as
      | { bibbleView?: AppView; project?: Project | null }
      | null
    if (!currentState?.bibbleView) {
      window.history.replaceState(
        { bibbleView: 'dashboard', project: null },
        '',
        window.location.href
      )
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as
        | { bibbleView?: AppView; project?: Project | null }
        | null
      const nextView = state?.bibbleView ?? 'dashboard'
      setCurrentView(nextView)
      setSelectedProject(state?.project ?? null)
      setInitialPrompt('')
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [isAuthenticated, isPasswordRecovery])

  function navigateTo(nextView: AppView, project: Project | null = null, prompt = '') {
    setSelectedProject(project)
    setInitialPrompt(prompt)
    setCurrentView(nextView)
    window.history.pushState(
      { bibbleView: nextView, project },
      '',
      window.location.href
    )
  }

  // Open the general AI Companion.
  function openCompanion(prompt = '') {
    navigateTo('workspace', null, prompt)
  }

  // Open a selected project.
  function openProject(project: Project) {
    navigateTo('project-workspace', project, '')
  }

  function returnToDashboard() {
    navigateTo('dashboard', null, '')
  }

  function returnToProjects() {
    navigateTo('projects', null, '')
  }

  // Open the Templates page.
  function openTemplates() {
    navigateTo('templates', null, '')
  }

  // Open the profile editor.
  function openProfileEditor() {
    if (!profile) return

    setProfileName(profile.display_name)
    setProfileNotice('')
    setIsProfileEditorOpen(true)
  }

  // Save the edited name to Supabase Auth metadata.
  async function handleProfileUpdate(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    const trimmedName = profileName.trim()

    if (!trimmedName) {
      setProfileNotice('Please enter a valid name.')
      return
    }

    setIsSavingProfile(true)
    setProfileNotice('')

    try {
      const updatedProfile = await updateMyProfile(trimmedName)

      setProfile(updatedProfile)
      setProfileName(updatedProfile.display_name)
      setProfileNotice('Your profile has been updated.')

      window.setTimeout(() => {
        setIsProfileEditorOpen(false)
        setProfileNotice('')
      }, 900)
    } catch (error) {
      setProfileNotice(
        error instanceof Error
          ? error.message
          : 'Could not update your profile.'
      )
    } finally {
      setIsSavingProfile(false)
    }
  }

  // Log out and clear local session data.
  function handleLogout() {
    clearSession()
    setIsAuthenticated(false)
    setProfile(null)
    setIsProfileEditorOpen(false)
    setSelectedProject(null)
    setInitialPrompt('')
    setCurrentView('dashboard')
    setEmail('')
    setPassword('')
    setName('')
    setNotice('You have been logged out.')
  }

  // Authenticated application.
  if (isAuthenticated && !isPasswordRecovery) {
    if (isProfileLoading || !profile) {
      return (
        <main className="auth-page">
          <section className="form-panel">
            <div className="form-card">
              <div className="brand">
                <span className="brand-icon">
                  <Feather size={21} />
                </span>
                <span className="brand-name">Bibble</span>
              </div>
              <p>Loading your creative space...</p>
            </div>
          </section>
        </main>
      )
    }

    return (
      <ToastProvider>
       <div
         key={`${currentView}-${selectedProject?.id ?? 'none'}`}
         className="bibble-page-enter"
       >
       {currentView === 'project-workspace' && selectedProject ? (
 <AIWorkspace
  project={selectedProject}
  onBackToProjects={returnToProjects}
  onOpenProjects={() => navigateTo('projects')}
  onOpenTemplates={openTemplates}
  userName={profile.display_name}
  userEmail={profile.email}
/>
       ) : currentView === 'workspace' ? (
 <AIWorkspace
  onBackToDashboard={returnToDashboard}
  initialPrompt={initialPrompt}
  onOpenProjects={() => navigateTo('projects')}
  onOpenTemplates={openTemplates}
  userName={profile.display_name}
  userEmail={profile.email}
/>
        ) : currentView === 'projects' ? (
          <MyProjects
            onBackToDashboard={returnToDashboard}
            onOpenProject={openProject}
          />
        ) : currentView === 'templates' ? (
          <Templates
            onBackToDashboard={returnToDashboard}
            onOpenProjects={() => navigateTo('projects')}
            onOpenCompanion={openCompanion}
            userName={profile.display_name}
            userEmail={profile.email}
          />
        ) : (
          <Dashboard
            onOpenCompanion={openCompanion}
            onOpenProjects={() => navigateTo('projects')}
            onOpenTemplates={openTemplates}
            onOpenProject={openProject}
            onOpenCommandMenu={() => setCommandMenuOpen(true)}
            userName={profile.display_name}
            userEmail={profile.email}
            onEditProfile={openProfileEditor}
            onLogout={handleLogout}
          />
        )}
       </div>

       <CommandMenu
         open={commandMenuOpen}
         onClose={() => setCommandMenuOpen(false)}
         projects={commandProjects}
         onDashboard={returnToDashboard}
         onProjects={() => navigateTo('projects')}
         onCompanion={() => openCompanion()}
         onTemplates={openTemplates}
         onOpenProject={openProject}
         onEditProfile={openProfileEditor}
         onLogout={handleLogout}
       />

        {isProfileEditorOpen && (
          <div
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setIsProfileEditorOpen(false)
              }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              background: 'rgba(45, 32, 39, 0.42)',
              backdropFilter: 'blur(5px)',
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="profile-editor-title"
              style={{
                width: '100%',
                maxWidth: 430,
                padding: 28,
                borderRadius: 22,
                background: '#FFFCFA',
                color: '#40333E',
                boxShadow: '0 20px 70px rgba(45, 32, 39, 0.18)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 22,
                }}
              >
                <div>
                  <span
                    style={{
                      color: '#BD4C6C',
                      fontSize: 12,
                      fontWeight: 700,
                      letterSpacing: 1.2,
                    }}
                  >
                    YOUR ACCOUNT
                  </span>
                  <h2
                    id="profile-editor-title"
                    style={{ margin: '7px 0 0', fontSize: 24 }}
                  >
                    Edit profile
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProfileEditorOpen(false)}
                  aria-label="Close profile editor"
                  style={{
                    border: 0,
                    background: '#F5E8E3',
                    borderRadius: 12,
                    padding: 9,
                    cursor: 'pointer',
                  }}
                >
                  <X size={19} />
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 13,
                  marginBottom: 22,
                  padding: 14,
                  borderRadius: 15,
                  background: '#F5E8E3',
                }}
              >
                <span
                  style={{
                    width: 44,
                    height: 44,
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: '50%',
                    background: '#BD4C6C',
                    color: 'white',
                  }}
                >
                  <UserRound size={21} />
                </span>

                <div style={{ minWidth: 0 }}>
                  <strong>{profile.display_name}</strong>
                  <p
                    style={{
                      margin: '4px 0 0',
                      fontSize: 13,
                      color: '#857780',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {profile.email}
                  </p>
                </div>
              </div>

              <form onSubmit={handleProfileUpdate}>
                <label
                  htmlFor="profile-display-name"
                  style={{
                    display: 'block',
                    marginBottom: 8,
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Display name
                </label>

                <input
                  id="profile-display-name"
                  type="text"
                  value={profileName}
                  onChange={(event) =>
                    setProfileName(event.target.value)
                  }
                  maxLength={80}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '13px 14px',
                    border: '1px solid #EEDBD3',
                    borderRadius: 12,
                    background: '#FFFCFA',
                    color: '#40333E',
                    fontSize: 15,
                    outlineColor: '#BD4C6C',
                  }}
                />

                <p
                  style={{
                    margin: '8px 0 18px',
                    fontSize: 12,
                    color: '#857780',
                  }}
                >
                  Your name is saved to your account.
                </p>

                {profileNotice && (
                  <p
                    role="status"
                    style={{
                      marginBottom: 14,
                      fontSize: 13,
                      color: profileNotice.includes('updated')
                        ? '#287A52'
                        : '#BD4C6C',
                    }}
                  >
                    {profileNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 9,
                    padding: '13px 16px',
                    border: 0,
                    borderRadius: 12,
                    background: '#BD4C6C',
                    color: 'white',
                    fontWeight: 600,
                    cursor: isSavingProfile ? 'wait' : 'pointer',
                    opacity: isSavingProfile ? 0.7 : 1,
                  }}
                >
                  <Save size={17} />
                  {isSavingProfile ? 'Saving...' : 'Save changes'}
                </button>
              </form>

              <button
                type="button"
                onClick={handleLogout}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 12,
                  padding: 12,
                  border: '1px solid #EEDBD3',
                  borderRadius: 12,
                  background: 'transparent',
                  color: '#BD4C6C',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <LogOut size={17} />
                Log out
              </button>
            </section>
          </div>
        )}
      </ToastProvider>
    )
  }

  // Login and registration screen.
  return (
    <main className="auth-page">
      <header className="auth-header">
        <a
          href="/"
          className="brand"
          aria-label="Bibble home"
        >
          <span className="brand-icon">
            <Feather size={21} />
          </span>
          <span className="brand-name">Bibble</span>
        </a>

        <div className="header-caption">
          <span>ভাবো · লেখো · সাজাও</span>
          <span className="header-dot">✦</span>
          <span>Your creative companion</span>
        </div>
      </header>

      <section className="auth-layout">
        <aside className="welcome-panel">
          <div className="welcome-content">
            <span className="eyebrow">
              <Sparkles size={14} />
              A SPACE FOR YOUR IMAGINATION
            </span>

            <h1>
              Every idea
              <br />
              has a <span>story.</span>
            </h1>

            <p className="welcome-bengali">
              প্রতিটি ভাবনারই একটা গল্প আছে।
            </p>
            
            <p className="welcome-description">
              Find your words, explore your imagination, and create
              something that feels entirely yours.
            </p>
            <BibbleMuse mood={museMood} />


            <div className="feature-list">
              <div className="feature-item">
                <span className="feature-icon pink">
                  <PenLine size={19} />
                </span>
                <div>
                  <strong>Find your voice</strong>
                  <span>
                    Turn little thoughts into big ideas.
                  </span>
                </div>
              </div>

              <div className="feature-item">
                <span className="feature-icon lavender">
                  <BookOpen size={19} />
                </span>
                <div>
                  <strong>Build your stories</strong>
                  <span>
                    Keep every creative project together.
                  </span>
                </div>
              </div>
            </div>
          </div>

         <div className="welcome-footer">
  <span className="welcome-footer-text">
    Made for the curious, the dreamers and the storytellers.
  </span>

  <LiveDateTime />
</div>
        </aside>

        <section className="form-panel">
          <div className="form-card">
            <div className="mobile-brand">
              <span className="brand-icon">
                <Feather size={20} />
              </span>
              <span className="brand-name">Bibble</span>
            </div>
            <MiniMuse />
            <div className="form-heading">
              <span className="eyebrow">
                YOUR CREATIVE SPACE
              </span>

              <h2>
                {isPasswordRecovery
                  ? 'Choose a new password'
                  : isForgotPassword
                    ? 'Reset your password'
                    : isRegister
                      ? 'Create your account'
                      : 'Welcome back'}
              </h2>

              <p>
                {isPasswordRecovery
                  ? 'Choose a new password for your Bibble account.'
                  : isForgotPassword
                    ? 'We will email you a secure password reset link.'
                    : isRegister
                      ? 'Your next great idea starts here.'
                      : 'Pick up where your imagination left off.'}
              </p>

              {!isPasswordRecovery && !isForgotPassword && (
                <p className="form-bengali">
                  {isRegister
                    ? 'তোমার সৃজনশীল যাত্রা শুরু হোক।'
                    : 'আবার ফিরে আসার জন্য ধন্যবাদ।'}
                </p>
              )}
            </div>

            {!isPasswordRecovery && !isForgotPassword && (
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                className={!isRegister ? 'active' : ''}
                onClick={() => changeMode('login')}
              >
                Log in
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                className={isRegister ? 'active' : ''}
                onClick={() => changeMode('register')}
              >
                Create account
              </button>
            </div>
            )}

            {isPasswordRecovery ? (
              <form onSubmit={handlePasswordResetSubmit}>
                {recoverySession ? (
                  <>
                    <div className="form-field">
                      <label htmlFor="new-password">New password</label>
                      <input
                        id="new-password"
                        type="password"
                        value={newPassword}
                        onChange={(event) =>
                          setNewPassword(event.target.value)
                        }
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="confirm-new-password">
                        Confirm new password
                      </label>
                      <input
                        id="confirm-new-password"
                        type="password"
                        value={confirmNewPassword}
                        onChange={(event) =>
                          setConfirmNewPassword(event.target.value)
                        }
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="submit-button"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Please wait...' : 'Update password'}
                    </button>
                  </>
                ) : (
                  <p className="form-notice" role="alert">
                    This password reset link is invalid or expired. Request a
                    new link to continue.
                  </p>
                )}
                {notice && (
                  <p className="form-notice" role="status">{notice}</p>
                )}
                <button
                  type="button"
                  className="forgot-password-button"
                  onClick={() => {
                    clearPasswordRecoveryUrl()
                    setRecoverySession(null)
                    setIsPasswordResetLink(false)
                    setIsForgotPassword(false)
                    setNotice('')
                  }}
                >
                  Back to log in
                </button>
              </form>
            ) : isForgotPassword ? (
              <form onSubmit={handleForgotPasswordSubmit}>
                <div className="form-field">
                  <label htmlFor="reset-email">Email address</label>
                  <input
                    id="reset-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="submit-button"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Please wait...' : 'Send reset link'}
                </button>
                {notice && (
                  <p className="form-notice" role="status">{notice}</p>
                )}
                <button
                  type="button"
                  className="forgot-password-button"
                  onClick={() => {
                    setIsForgotPassword(false)
                    setNotice('')
                  }}
                >
                  Back to log in
                </button>
              </form>
            ) : (
            <form onSubmit={handleSubmit}>
              {isRegister && (
                <div className="form-field">
                  <label htmlFor="name">
                    Your name
                  </label>

                  <input
                    id="name"
                    type="text"
                    placeholder="What should we call you?"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </div>
              )}

              <div className="form-field">
                <label htmlFor="email">
                  Email address
                </label>

               <input
         id="email"
         type="email"
        placeholder="you@example.com"
     value={email}
        onChange={(event) =>
         setEmail(event.target.value)
        }
  onFocus={() => setMuseMood('email')}
      autoComplete="email"
       required
              />
              </div>

              <div className="form-field">
                <div className="label-row">
                  <label htmlFor="password">
                    Password
                  </label>

                  {isRegister && (
                    <span className="field-hint">
                      At least 8 characters
                    </span>
                  )}
                </div>

                <div className="password-input">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setMuseMood(showPassword ? 'innocent' : 'password')
                    }}
                    onFocus={() => {
                      setMuseMood(showPassword ? 'innocent' : 'password')
                    }}
                    autoComplete={
                      isRegister
                        ? 'new-password'
                        : 'current-password'
                    }
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={togglePasswordVisibility}
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {!isRegister && (
                <div className="form-extra">
                  <span className="remember-note">
                    Your ideas are yours. Always.
                  </span>
                  <button
                    type="button"
                    className="forgot-password-button"
                    onClick={() => {
                      setIsForgotPassword(true)
                      setNotice('')
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="submit-button"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Please wait...'
                  : isRegister
                    ? 'Create my account'
                    : 'Log in to Bibble'}

                {!isSubmitting && (
                  <ArrowRight size={18} />
                )}
              </button>

              {notice && (
                <p className="form-notice" role="status">
                  {notice}
                </p>
              )}
            </form>
            )}

            {!isPasswordRecovery && !isForgotPassword && (
            <p className="switch-mode">
              {isRegister
                ? 'Already have an account?'
                : "Don't have an account yet?"}{' '}

              <button
                type="button"
                onClick={() =>
                  changeMode(isRegister ? 'login' : 'register')
                }
              >
                {isRegister ? 'Log in' : 'Create one'}
              </button>
            </p>
            )}

            {!isPasswordRecovery && !isForgotPassword && (
            <p className="terms-note">
              By continuing, you agree to use Bibble responsibly and respect
              the creativity of others.
            </p>
            )}
          </div>
        </section>
      </section>

      <footer className="auth-bottom">
        <span>© 2026 Bibble</span>
        <span>
          Made with imagination <span className="heart">♥</span>
        </span>
      </footer>
    </main>
  )
}

export default App
