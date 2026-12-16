import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { ErrorState } from './ErrorState'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  hasError: boolean
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled route error', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title="This page could not be displayed"
          description="Something went wrong while showing this page."
          action={<Link to="/products">Go to products</Link>}
        />
      )
    }

    return this.props.children
  }
}

export function RouteErrorBoundary({ children }: ErrorBoundaryProps) {
  const location = useLocation()

  return <ErrorBoundary key={location.key}>{children}</ErrorBoundary>
}
