'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/components/providers'
import { Button, Label, TextInput } from '@/components/ui'

export default function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    const r = login(username, password)
    if (r.ok) router.replace('/')
    else setError(r.message)
  }

  return (
    <div className="login-wrap">
      <div className="lm-panel login-card">
        <div className="login-brand">
          <span className="brand-mark">MF</span>
          <span className="brand-text">
            <span className="brand-name">MedFab</span>
            <span className="brand-tag">Medical Device Back Office</span>
          </span>
        </div>
        <h1 style={{ margin: 0, font: '700 24px/28px var(--font-sans)', letterSpacing: '-.011em', color: 'var(--neutral-100)' }}>Sign in</h1>
        <div className="login-form">
          <div className="lm-formitem">
            <Label htmlFor="username" required>Username</Label>
            <TextInput id="username" name="username" value={username} placeholder="Enter username" invalid={Boolean(error)} autoFocus onChange={(v) => { setUsername(v); setError('') }} onEnter={submit} />
          </div>
          <div className="lm-formitem">
            <Label htmlFor="password" required>Password</Label>
            <TextInput id="password" name="password" type="password" value={password} placeholder="Enter password" invalid={Boolean(error)} onChange={(v) => { setPassword(v); setError('') }} onEnter={submit} />
            {error && <div className="lm-helper is-danger">{error}</div>}
          </div>
          <Button variant="primary" big onClick={submit}>Sign in</Button>
        </div>
        <div className="muted" style={{ font: '400 12px/18px var(--font-sans)' }}>Practice app for PostHog tracking. Use the demo account provided to you.</div>
      </div>
    </div>
  )
}
