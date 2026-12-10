import { Component, type ReactNode } from 'react'

export class CommuteErrorBoundary extends Component<{ children: ReactNode; onBack: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (this.state.failed) return <main className="commute-loading" role="alert"><h1>Commute couldn’t open.</h1><p>Check your connection and reload to try again. Your calendar is still available.</p><div><button className="secondary-action" type="button" onClick={this.props.onBack}>Back to calendar</button> <button className="primary-button" type="button" onClick={() => window.location.reload()}>Reload Commute</button></div></main>
    return this.props.children
  }
}
