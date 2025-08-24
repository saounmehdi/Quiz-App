import React, { useEffect, useState } from 'react'
import axios from 'axios'

export default function Leaderboard(){
  const [board, setBoard] = useState([])
  useEffect(()=>{ load() }, [])
  async function load(){ try{ const res = await axios.get('/api/leaderboard'); setBoard(res.data) }catch(e){ console.error(e) } }
  return (
    <div className="card">
      <h2>Leaderboard</h2>
      <ol className="leaderboard-list">
        {board.map((b,i)=> (
          <li key={i}><strong>{b.name}</strong> — {b.total} pts ({b.correct} correct)</li>
        ))}
      </ol>
    </div>
  )
}
