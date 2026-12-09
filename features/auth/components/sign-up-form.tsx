'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { DEFAULT_AUTH_DESTINATION, safeNextPath, withNext } from '../safe-next-path'

export function SignUpForm({
  className,
  next,
  ...props
}: React.ComponentPropsWithoutRef<'div'> & { next?: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    if (password !== repeatPassword) {
      setError('비밀번호가 서로 달라요.')
      setIsLoading(false)
      return
    }

    try {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      // Email confirmation is disabled, so sign-up returns a session right away.
      if (!data.session) {
        throw new Error('가입은 됐지만 바로 로그인하지 못했어요. 로그인 화면에서 다시 시도해 주세요.')
      }
      const next = new URLSearchParams(window.location.search).get('next')
      router.push(safeNextPath(next, DEFAULT_AUTH_DESTINATION))
      // The shared header is server-rendered in the root layout, so refresh it.
      router.refresh()
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : '가입하지 못했어요.')
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">회원가입</CardTitle>
          <CardDescription>새 계정을 만드세요.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">이메일</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">비밀번호</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="repeat-password">비밀번호 확인</Label>
                <Input
                  id="repeat-password"
                  type="password"
                  required
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? '계정을 만드는 중...' : '회원가입'}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
              이미 계정이 있나요?{' '}
              <Link href={withNext('/auth/login', next)} className="underline underline-offset-4">
                로그인
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
