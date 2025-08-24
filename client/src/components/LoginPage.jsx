import React from 'react'

export default function LoginPage(){
  return (
    <div className="card center">
      <h1>Welcome to QuickQuiz</h1>
      <p>Sign in to save your progress and appear on the leaderboard.</p>
      <div className="actions">
        <a className="btn primary" href="/auth/google">Sign in with Google</a>
        <a className="btn" href="/quiz">Play as Guest</a>
      </div>
    </div>
  )
}
