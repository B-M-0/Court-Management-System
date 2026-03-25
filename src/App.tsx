import { useState, useEffect } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { LoginForm } from "@/components/login-form"
import { PlayerManagement } from "@/components/player-management"
import { CourtManagement } from "@/components/court-management"
import { ErrorBoundary } from "@/components/error-boundary"

function DynamicSidebarTrigger() {
  const { state } = useSidebar()

  return (
    <div
      className={`fixed top-3 z-50 transition-all duration-200 ease-linear ${state === "expanded"
        ? "left-[calc(var(--sidebar-width)-2.5rem)] text-sidebar-foreground"
        : "left-3 text-foreground"
        }`}
    >
      <SidebarTrigger />
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [showLogin, setShowLogin] = useState(false)
  const [activeTab, setActiveTab] = useState("Court Management")

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) setShowLogin(false) // Auto-hide login form on success
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <SidebarProvider>
      <AppSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <DynamicSidebarTrigger />
      <main className="relative flex flex-col w-full h-screen bg-background text-foreground overflow-hidden">

        {/* Top Header Bar */}
        <header className="flex-none h-13 w-full pr-2 flex justify-end items-center">
          {session ? (
            <div className="flex items-center gap-4">
              <span className="text-sm border rounded-full px-3 py-1 bg-muted/50 border-border text-muted-foreground shadow-sm">{session.user.email}</span>
              <button
                onClick={() => supabase.auth.signOut()}
                className="text-sm font-medium underline text-destructive hover:text-destructive/80"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLogin(!showLogin)}
              className="text-sm font-medium border px-4 py-1.5 rounded-md hover:bg-muted bg-background shadow-sm"
            >
              {showLogin ? "Cancel" : "Sign in to Database"}
            </button>
          )}
        </header>

        <div className="flex-1 min-h-0 overflow-hidden">
          <ErrorBoundary>
            {showLogin && !session ? (
              <LoginForm />
            ) : (
              <>
                {activeTab === "Court Management" ? (
                  session ? (
                    <CourtManagement />
                  ) : (
                    <div className="mt-8 p-6 border border-border rounded-lg bg-muted/20 text-center max-w-lg mx-auto">
                      <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
                      <p className="text-sm text-muted-foreground mb-6">You must be signed in to access live Court Management data.</p>
                      <button
                        onClick={() => setShowLogin(true)}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium"
                      >
                        Sign In Now
                      </button>
                    </div>
                  )
                ) : activeTab === "Player Management" ? (
                  session ? (
                    <PlayerManagement />
                  ) : (
                    <div className="mt-8 p-6 border border-border rounded-lg bg-muted/20 text-center max-w-lg mx-auto">
                      <h2 className="text-xl font-semibold mb-2">Supabase Authentication Required</h2>
                      <p className="text-sm text-muted-foreground mb-6">You must be signed in to easily modify or fetch players from our database.</p>
                      <button
                        onClick={() => setShowLogin(true)}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium"
                      >
                        Sign In Now
                      </button>
                    </div>
                  )
                ) : (
                  <>
                    <h1 className="text-3xl font-bold tracking-tight text-primary">{activeTab}</h1>
                    <p className="text-muted-foreground mt-2">Welcome to {activeTab}. Use the sidebar to navigate the application.</p>
                  </>
                )}
              </>
            )}
          </ErrorBoundary>
        </div>
      </main>
    </SidebarProvider>
  )
}