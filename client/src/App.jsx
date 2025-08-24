import React from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import LoginPage from './components/LoginPage'
import QuizPage from './components/QuizPage'
import Leaderboard from './components/Leaderboard'

export default function App(){
  return (
    <div className="app-root">
      <nav className="topbar">
        <Link to="/">Home</Link>
        <Link to="/leaderboard">Leaderboard</Link>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<LoginPage/>} />
          <Route path="/quiz" element={<QuizPage/>} />
          <Route path="/leaderboard" element={<Leaderboard/>} />
        </Routes>
      </main>
    </div>
  )
}
