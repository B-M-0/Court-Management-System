import { useState, useEffect } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { LoginForm } from "@/components/login-form"
import { PlayerManagement } from "@/components/player-management"
import { CourtManagement } from "@/components/court-management"
import { Membership } from "@/components/membership"
import { EquipmentLoans } from "@/components/equipment-loans"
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

function DynamicAuthActions({ session, showLogin, setShowLogin }: { session: Session | null, showLogin: boolean, setShowLogin: (v: boolean) => void }) {
  const { state } = useSidebar()
  const isExpanded = state === "expanded"

  return (
    <div className="absolute top-3 right-3 lg:top-8 lg:right-6 z-40 flex justify-end items-center">
      {session ? (
        <div className={`flex items-center bg-background/50 backdrop-blur-sm p-1.5 rounded-full border shadow-sm transition-all duration-300 ${isExpanded ? "gap-0 xl:gap-3" : "gap-0 lg:gap-3"
          }`}>
          <span
            className={`text-xs sm:text-sm font-medium text-muted-foreground truncate transition-all duration-300 overflow-hidden min-w-0 ${isExpanded
              ? "w-0 max-w-0 px-0 opacity-0 xl:w-auto xl:max-w-[200px] xl:px-3 xl:opacity-100"
              : "w-0 max-w-0 px-0 opacity-0 lg:w-auto lg:max-w-[250px] lg:px-3 lg:opacity-100"
              }`}
            title={session.user.email}
          >
            {session.user.email}
          </span>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-xs sm:text-sm font-semibold text-destructive hover:text-destructive/80 bg-destructive/10 px-3 py-1 rounded-full transition-colors flex-shrink-0"
          >
            Sign out
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowLogin(!showLogin)}
          className="text-sm font-semibold border px-4 py-1.5 rounded-full hover:bg-muted bg-background shadow-sm transition-colors"
        >
          {showLogin ? "Cancel" : "Sign in"}
        </button>
      )}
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
      {/* 
        SidebarProvider internally creates the parent flex-box! 
        By using flex-1 here, the main content scales perfectly alongside the Sidebar without overflowing the screen.
      */}
      <main className="relative flex-1 flex flex-col h-screen bg-background text-foreground overflow-hidden">

        {/* Absolute Authentication Actions */}
        <DynamicAuthActions
          session={session}
          showLogin={showLogin}
          setShowLogin={setShowLogin}
        />

        <div className="flex flex-col w-full flex-1 py-4 pl-14 pr-4 lg:py-6 lg:pl-16 lg:pr-6 overflow-hidden mt-8 lg:mt-0">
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
                ) : activeTab === "Membership" ? (
                  session ? (
                    <Membership />
                  ) : (
                    <div className="mt-8 p-6 border border-border rounded-lg bg-muted/20 text-center max-w-lg mx-auto">
                      <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
                      <p className="text-sm text-muted-foreground mb-6">You must be signed in to manage memberships.</p>
                      <button onClick={() => setShowLogin(true)} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium">Sign In Now</button>
                    </div>
                  )
                ) : activeTab === "Equipment Loans" ? (
                  session ? (
                    <EquipmentLoans />
                  ) : (
                    <div className="mt-8 p-6 border border-border rounded-lg bg-muted/20 text-center max-w-lg mx-auto">
                      <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
                      <p className="text-sm text-muted-foreground mb-6">You must be signed in to access equipment loans.</p>
                      <button onClick={() => setShowLogin(true)} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium">Sign In Now</button>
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