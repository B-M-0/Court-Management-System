import { Component } from "react"
import type { ErrorInfo, ReactNode } from "react"
import { AlertTriangle } from "lucide-react"

interface Props {
  children?: ReactNode
}

interface State {
  hasError: boolean
  errorMsg: string
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMsg: ""
  }

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, errorMsg: error.message }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo)
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-destructive/10 border border-destructive rounded-lg text-destructive m-4">
          <AlertTriangle className="h-10 w-10 mb-4" />
          <h2 className="text-xl font-bold mb-2">Something went wrong.</h2>
          <p className="font-mono text-sm opacity-80 text-center max-w-lg mb-6">
            {this.state.errorMsg}
          </p>
          <button 
            className="px-4 py-2 bg-destructive text-white hover:bg-destructive/90 rounded-md text-sm font-medium transition-colors"
            onClick={() => window.location.reload()}
          >
            Reload Page
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
