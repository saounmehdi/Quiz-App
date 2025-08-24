const express = require('express');
const fs = require('fs');
const path = require('path');
const xml2js = require('xml2js');
const mongoose = require('mongoose');
const passport = require('passport');
const session = require('express-session');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/quizapp';

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=>console.log('MongoDB connected'))
  .catch(err=>console.error(err));

const app = express();
app.use(cors());
app.use(express.json());

// Models
const userSchema = new mongoose.Schema({
  googleId: String,
  name: String,
  avatar: String
});
const User = mongoose.model('User', userSchema);

const scoreSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  correct: Number,
  baseScore: Number,
  timeBonus: Number,
  total: Number,
  date: { type: Date, default: Date.now }
});
const Score = mongoose.model('Score', scoreSchema);

// Passport setup
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL || '/auth/google/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try{
    let user = await User.findOne({ googleId: profile.id });
    if(!user){
      user = await User.create({ googleId: profile.id, name: profile.displayName, avatar: profile.photos?.[0]?.value });
    }
    return done(null, user);
  }catch(err){ return done(err); }
}));

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try{ const user = await User.findById(id); done(null, user); } catch(err){ done(err); }
});

app.use(session({ secret: process.env.SESSION_SECRET || 'quiz_secret', resave: false, saveUninitialized: false }));
app.use(passport.initialize());
app.use(passport.session());

// Auth routes
app.get('/auth/google', passport.authenticate('google', { scope: ['profile'] }));
app.get('/auth/google/callback', passport.authenticate('google', { failureRedirect: '/' }), (req, res) => {
  res.redirect('/quiz');
});
app.get('/auth/logout', (req, res) => {
  req.logout(()=>{});
  res.redirect('/');
});

// Helper: load xml questions (with answers)
async function loadQuestions() {
  const xmlPath = path.join(__dirname, 'questions.xml');
  const xml = fs.readFileSync(xmlPath, 'utf8');
  const parsed = await xml2js.parseStringPromise(xml, { explicitArray: true });
  const raw = parsed.quiz.question || [];
  const questions = raw.map(q => ({
    id: q.$.id || '',
    text: q.text?.[0] || '',
    options: (q.option || []).map(o => o || ''),
    answerIndex: q.answer ? parseInt(q.answer[0],10) : 0
  }));
  return questions;
}

// API: public questions (no answers)
app.get('/api/questions', async (req,res)=>{
  try{
    let questions = await loadQuestions();
    questions = questions.sort(()=>0.5 - Math.random()).slice(0,20);
    const safe = questions.map(q=>({ id: q.id, text: q.text, options: q.options }));
    res.json(safe);
  }catch(err){ console.error(err); res.status(500).json({ error: 'Failed to load questions' }); }
});

// API: validate answer (server-side)
app.post('/api/validate', async (req,res)=>{
  try{
    const { questionId, selectedIndex } = req.body;
    const questions = await loadQuestions();
    const q = questions.find(x => x.id == questionId || x.id == String(questionId));
    if(!q) return res.status(404).json({ error: 'Question not found' });
    const correct = (parseInt(selectedIndex,10) === q.answerIndex);
    res.json({ correct });
  }catch(err){ console.error(err); res.status(500).json({ error: 'Failed to validate' }); }
});

// API: submit score
app.post('/api/score', async (req,res)=>{
  try{
    const { correct, baseScore, timeBonus } = req.body;
    const total = (baseScore||0) + (timeBonus||0);
    const entry = new Score({ user: req.user?._id, name: req.user?.name || 'Guest', correct, baseScore, timeBonus, total });
    await entry.save();
    res.json({ ok: true });
  }catch(err){ console.error(err); res.status(500).json({ error: 'Failed to save score' }); }
});

// API: leaderboard
app.get('/api/leaderboard', async (req,res)=>{
  try{
    const board = await Score.find().sort({ total: -1, timeBonus: -1 }).limit(20).lean();
    res.json(board.map(b=>({ name: b.name, total: b.total, correct: b.correct, date: b.date })));
  }catch(err){ console.error(err); res.status(500).json({ error: 'Failed to load leaderboard' }); }
});

// Serve static client if built
const distPath = path.join(__dirname, 'client', 'dist');
if(fs.existsSync(distPath)){
  app.use(express.static(distPath));
  app.get('*',(req,res)=>{ res.sendFile(path.join(distPath,'index.html')); });
} else {
  // serve a simple index
  app.get('/', (req,res)=>{
    res.sendFile(path.join(__dirname,'index.html'));
  });
}

app.listen(PORT, ()=> console.log(`Server running on http://localhost:${PORT}`));
