'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/stores/authStore'
import { MessageSquare } from 'lucide-react'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const router = useRouter()
  const { register, loginWithGoogle, error, clearError } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()

    // Validation
    if (!email || !password || !confirmPassword || !displayName) {
      toast.error('모든 필드를 입력해주세요.')
      return
    }

    if (password !== confirmPassword) {
      toast.error('비밀번호가 일치하지 않습니다.')
      return
    }

    if (password.length < 6) {
      toast.error('비밀번호는 최소 6자 이상이어야 합니다.')
      return
    }

    setIsLoading(true)
    try {
      await register(email, password, displayName)
      toast.success('회원가입 성공! 환영합니다!')
      router.push('/chat')
    } catch (error) {
      // Error is handled by the store
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSignup = async () => {
    clearError()
    setIsLoading(true)

    try {
      await loginWithGoogle()
      toast.success('회원가입 성공! 환영합니다!')
      router.push('/chat')
    } catch (error) {
      // Error is handled by the store
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/5 relative overflow-hidden p-4">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 -left-20 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 -right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-1/3 right-1/3 w-64 h-64 bg-secondary/10 rounded-full blur-3xl animate-pulse delay-300"></div>
      </div>

      <div className="w-full max-w-md relative z-10 animate-fade-in-up">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4 group">
            <div className="absolute inset-0 bg-gradient-to-r from-secondary to-primary rounded-xl blur opacity-75 group-hover:opacity-100 transition duration-500 animate-pulse"></div>
            <div className="relative w-20 h-20 bg-gradient-to-br from-secondary to-primary rounded-xl flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform duration-300">
              <MessageSquare className="w-12 h-12 text-primary-foreground" />
            </div>
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-background shadow-lg animate-pulse"></div>
          </div>
          <h1 className="text-4xl font-black bg-gradient-to-r from-secondary via-primary to-secondary bg-clip-text text-transparent animate-gradient bg-300%">
            GM Bot
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">당신만의 AI 어시스턴트</p>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2 h-2 bg-secondary/50 rounded-full"></div>
            <p className="text-xs text-muted-foreground font-semibold">Powered by GM Studio</p>
            <div className="w-2 h-2 bg-primary/50 rounded-full"></div>
          </div>
        </div>

        {/* Register Form */}
        <div className="bg-card/70 backdrop-blur-xl border-2 border-border/50 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          {/* Decorative gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 via-transparent to-primary/5 pointer-events-none"></div>
          
          <div className="relative">
            <h2 className="text-2xl font-bold text-center mb-2">회원가입</h2>
            <p className="text-center text-sm text-muted-foreground mb-6">새로운 계정을 만들어 시작하세요</p>

          {error && (
            <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md mb-4 text-sm">
              {error}
            </div>
          )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="displayName" className="block text-sm font-semibold text-foreground">
                  이름
                </label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder="홍길동"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isLoading}
                  autoComplete="name"
                  className="h-12 bg-background/50 border-2 focus:border-secondary transition-all duration-300"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="block text-sm font-semibold text-foreground">
                  이메일
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  autoComplete="email"
                  className="h-12 bg-background/50 border-2 focus:border-secondary transition-all duration-300"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-semibold text-foreground">
                  비밀번호
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="new-password"
                  className="h-12 bg-background/50 border-2 focus:border-secondary transition-all duration-300"
                />
                <p className="text-xs text-muted-foreground mt-1">최소 6자 이상 입력해주세요</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-foreground">
                  비밀번호 확인
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="new-password"
                  className="h-12 bg-background/50 border-2 focus:border-secondary transition-all duration-300"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-secondary to-primary hover:opacity-90 text-white font-bold shadow-lg hover:shadow-xl transition-all duration-300 text-base mt-6"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    가입 중...
                  </div>
                ) : (
                  '회원가입'
                )}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t-2 border-dashed border-border"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-card/70 backdrop-blur-sm text-muted-foreground font-medium">또는</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-12 border-2 hover:border-secondary hover:bg-secondary/5 transition-all duration-300 font-semibold group"
              onClick={handleGoogleSignup}
              disabled={isLoading}
            >
              <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Google로 계속하기
          </Button>

            <p className="text-center text-sm text-muted-foreground mt-6">
              이미 계정이 있으신가요?{' '}
              <Link href="/login" className="text-primary hover:text-secondary font-bold hover:underline transition-colors">
                로그인
              </Link>
            </p>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6 flex items-center justify-center gap-4">
          <div className="h-px w-16 bg-gradient-to-r from-transparent to-border"></div>
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors group">
            <span className="inline-flex items-center gap-2">
              <span>홈으로 돌아가기</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </span>
          </Link>
          <div className="h-px w-16 bg-gradient-to-l from-transparent to-border"></div>
        </div>
      </div>
    </div>
  )
}

