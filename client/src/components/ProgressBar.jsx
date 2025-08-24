import React from 'react'

export default function ProgressBar({ fraction }){
  const pct = Math.max(0, Math.min(1, fraction))*100
  return (
    <div className="progress-outer">
      <div className="progress-inner" style={{ width: `${pct}%` }} />
    </div>
  )
}
