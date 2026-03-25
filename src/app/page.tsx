import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { MessageSquare, Sparkles, Shield, Zap, Code2, Cpu, Boxes } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-primary/5 rounded-full blur-3xl"></div>
      </div>

      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-6 h-6 text-primary-foreground" />
            </div>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
          </div>
          <div>
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              GM Bot
            </span>
            <p className="text-[10px] text-muted-foreground -mt-1">by GM Studio</p>
          </div>
        </div>
        <nav className="flex gap-4">
          <Link href="/login">
            <Button variant="ghost" className="font-medium">로그인</Button>
          </Link>
          <Link href="/register">
            <Button className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 shadow-lg font-medium">
              시작하기
            </Button>
          </Link>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-16 md:py-24 text-center relative z-10">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Badge */}
          <div className="inline-block animate-fade-in">
            <div className="flex items-center gap-2 bg-gradient-to-r from-primary/20 to-secondary/20 backdrop-blur-sm border border-primary/20 px-5 py-2.5 rounded-full text-sm font-semibold shadow-lg">
              <Sparkles className="w-4 h-4 text-primary animate-pulse" />
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                GM Studio Presents
              </span>
              <div className="w-px h-4 bg-primary/30"></div>
              <span className="text-muted-foreground text-xs">Powered by Llama 3.1</span>
            </div>
          </div>
          
          {/* Main Headline */}
          <h1 className="text-6xl md:text-7xl lg:text-8xl font-black leading-tight tracking-tight">
            <span className="inline-block animate-slide-up">당신만의</span>{' '}
            <span className="inline-block animate-slide-up delay-100">
              <span className="bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-gradient bg-300%">
                AI
              </span>
            </span>
            <br />
            <span className="inline-block text-5xl md:text-6xl lg:text-7xl mt-2 animate-slide-up delay-200">
              <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                무한한 가능성
              </span>
            </span>
          </h1>
          
          {/* Subheadline */}
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed animate-fade-in-up">
            <strong className="text-foreground font-semibold">GM Studio</strong>가 만든 차세대 AI 어시스턴트.
            <br />
            완벽한 커스터마이징과 최고의 사용자 경험을 한번에.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in-up delay-300">
            <Link href="/register">
              <Button size="lg" className="text-lg px-10 py-6 bg-gradient-to-r from-primary to-secondary hover:opacity-90 shadow-2xl hover:shadow-primary/50 transition-all font-bold group">
                <Sparkles className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform" />
                무료로 시작하기
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-lg px-10 py-6 border-2 hover:border-primary hover:bg-primary/5 font-semibold group">
                둘러보기
                <MessageSquare className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-8 justify-center pt-8 text-sm animate-fade-in-up delay-500">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-muted-foreground">실시간 스트리밍</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse delay-300"></div>
              <span className="text-muted-foreground">무제한 대화</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse delay-700"></div>
              <span className="text-muted-foreground">완전 커스터마이징</span>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 mt-32 max-w-6xl mx-auto animate-fade-in-up delay-700">
          <div className="group bg-card/50 backdrop-blur-sm p-8 rounded-2xl border border-border/50 shadow-lg hover:shadow-2xl hover:border-primary/50 transition-all duration-300 hover:-translate-y-2">
            <div className="w-14 h-14 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <MessageSquare className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">자연스러운 대화</h3>
            <p className="text-muted-foreground leading-relaxed">
              최신 Llama 3.1 모델로 구동. 실시간 스트리밍으로 마치 사람과 대화하는 듯한 경험을 제공합니다.
            </p>
          </div>

          <div className="group bg-card/50 backdrop-blur-sm p-8 rounded-2xl border border-border/50 shadow-lg hover:shadow-2xl hover:border-secondary/50 transition-all duration-300 hover:-translate-y-2">
            <div className="w-14 h-14 bg-gradient-to-br from-secondary/20 to-secondary/10 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <Zap className="w-7 h-7 text-secondary" />
            </div>
            <h3 className="text-xl font-bold mb-3 group-hover:text-secondary transition-colors">완벽한 커스터마이징</h3>
            <p className="text-muted-foreground leading-relaxed">
              Temperature, 프롬프트, 파라미터까지. 모든 설정을 원하는 대로 조정하여 최적의 AI를 만드세요.
            </p>
          </div>

          <div className="group bg-card/50 backdrop-blur-sm p-8 rounded-2xl border border-border/50 shadow-lg hover:shadow-2xl hover:border-primary/50 transition-all duration-300 hover:-translate-y-2">
            <div className="w-14 h-14 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <Shield className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">프라이버시 보호</h3>
            <p className="text-muted-foreground leading-relaxed">
              Firebase 기반 보안. 당신의 모든 대화는 안전하게 암호화되어 저장되며, 절대 외부에 유출되지 않습니다.
            </p>
          </div>
        </div>

        {/* Tech Stack Section */}
        <div className="mt-32 max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                GM Studio 기술력
              </span>
            </h2>
            <p className="text-muted-foreground text-lg">최신 기술 스택으로 구축된 차세대 AI 플랫폼</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="bg-card/30 backdrop-blur-sm p-6 rounded-xl border border-border/50 hover:border-primary/50 transition-all text-center group">
              <Code2 className="w-8 h-8 mx-auto mb-3 text-primary group-hover:scale-110 transition-transform" />
              <p className="font-semibold">Next.js 14</p>
              <p className="text-xs text-muted-foreground mt-1">App Router</p>
            </div>
            <div className="bg-card/30 backdrop-blur-sm p-6 rounded-xl border border-border/50 hover:border-secondary/50 transition-all text-center group">
              <Cpu className="w-8 h-8 mx-auto mb-3 text-secondary group-hover:scale-110 transition-transform" />
              <p className="font-semibold">Llama 3.1</p>
              <p className="text-xs text-muted-foreground mt-1">8B Model</p>
            </div>
            <div className="bg-card/30 backdrop-blur-sm p-6 rounded-xl border border-border/50 hover:border-primary/50 transition-all text-center group">
              <Boxes className="w-8 h-8 mx-auto mb-3 text-primary group-hover:scale-110 transition-transform" />
              <p className="font-semibold">Firebase</p>
              <p className="text-xs text-muted-foreground mt-1">Database</p>
            </div>
            <div className="bg-card/30 backdrop-blur-sm p-6 rounded-xl border border-border/50 hover:border-secondary/50 transition-all text-center group">
              <Sparkles className="w-8 h-8 mx-auto mb-3 text-secondary group-hover:scale-110 transition-transform" />
              <p className="font-semibold">TypeScript</p>
              <p className="text-xs text-muted-foreground mt-1">Type Safe</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 mt-32 border-t relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <p className="font-bold text-foreground">GM Bot</p>
              <p className="text-xs text-muted-foreground">Powered by GM Studio</p>
            </div>
          </div>
          <div className="text-center md:text-right">
            <p className="text-muted-foreground text-sm">&copy; 2025 GM Studio. All rights reserved.</p>
            <p className="text-xs text-muted-foreground mt-1">Made with ❤️ in Korea</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

