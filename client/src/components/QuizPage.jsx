import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import ProgressBar from './ProgressBar'
import { useNavigate } from 'react-router-dom'

export default function QuizPage(){
  const [questions, setQuestions] = useState([])
  const [current, setCurrent] = useState(0)
  const [timeLeft, setTimeLeft] = useState(10)
  const [score, setScore] = useState(0)
  const [timeBonus, setTimeBonus] = useState(0)
  const [locked, setLocked] = useState(false)
  const timerRef = useRef(null)
  const navigate = useNavigate()

  useEffect(()=>{ fetchQuestions() }, [])

  async function fetchQuestions(){
    try{
      const res = await axios.get('/api/questions')
      setQuestions(res.data)
    }catch(e){ console.error(e) }
  }

  useEffect(()=>{
    if(questions.length===0) return
    setTimeLeft(10)
    setLocked(false)
    startTimer()
    return ()=> clearInterval(timerRef.current)
    // eslint-disable-next-line
  }, [current, questions])

  function startTimer(){
    clearInterval(timerRef.current)
    const start = Date.now()
    timerRef.current = setInterval(()=>{
      const elapsed = Math.floor((Date.now()-start)/1000)
      const left = 10 - elapsed
      setTimeLeft(left>0?left:0)
      if(left<=0){
        clearInterval(timerRef.current)
        nextQuestion()
      }
    }, 200)
  }

  async function submitAnswer(selectedIdx){
    if(locked) return
    setLocked(true)
    try{
      const qid = questions[current].id
      const res = await axios.post('/api/validate',{ questionId: qid, selectedIndex: selectedIdx })
      const correct = res.data.correct
      if(correct){
        setScore(s=>s+10)
        setTimeBonus(tb=>tb+timeLeft)
      }
    }catch(e){
      console.error('Validation failed',e)
    }
    setTimeout(()=> nextQuestion(), 700)
  }

  function nextQuestion(){
    clearInterval(timerRef.current)
    if(current+1 >= questions.length) return finishQuiz()
    setCurrent(c=>c+1)
  }

  async function finishQuiz(){
    try{
      await axios.post('/api/score',{ correct: null, baseScore: score, timeBonus })
    }catch(e){ console.warn('Could not save score', e) }
    navigate('/leaderboard')
  }

  if(questions.length===0) return <div className="card">Loading questions...</div>

  const q = questions[current]
  return (
    <div className="quiz-card card">
      <div className="quiz-header">
        <div>Question {current+1}/{questions.length}</div>
        <div>Score: {score + timeBonus}</div>
      </div>
      <h2 className="qtext">{q.text}</h2>
      <ProgressBar fraction={timeLeft/10} />
      <div className="options">
        {q.options.map((opt, idx)=> (
          <button key={idx} className="option-btn" onClick={()=>submitAnswer(idx)} disabled={locked}>{opt}</button>
        ))}
      </div>
      <div className="hint">Time left: {timeLeft}s</div>
    </div>
  )
}
