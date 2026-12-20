const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const emailOK = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 7*24*60*60*1000 });

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2 || name.length > 80) return res.status(400).json({ error: 'Name must be 2–80 characters.' });
    if (!emailOK(email) || email.length > 190) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 8 || password.length > 72) return res.status(400).json({ error: 'Password must be 8–72 characters.' });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)', [name,email,hash]);
    await pool.execute('INSERT INTO settings (user_id) VALUES (?)', [result.insertId]);
    const token = jwt.sign({ sub: String(result.insertId) }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('ss_token', token, cookieOptions()).status(201).json({ user: { id: result.insertId, name, email } });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An account with this email already exists.' });
    next(e);
  }
});
router.post('/login', async (req,res,next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!emailOK(email) || !password) return res.status(400).json({ error: 'Enter your email and password.' });
    const [rows] = await pool.execute('SELECT id,name,email,password_hash FROM users WHERE email=? LIMIT 1',[email]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) return res.status(401).json({ error: 'Incorrect email or password.' });
    const u = rows[0], token = jwt.sign({ sub: String(u.id) }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('ss_token', token, cookieOptions()).json({ user: { id:u.id, name:u.name, email:u.email } });
  } catch(e) { next(e); }
});
router.post('/logout', (_req,res) => res.clearCookie('ss_token', { httpOnly:true, sameSite:'lax', secure:process.env.NODE_ENV==='production' }).json({ ok:true }));
router.get('/me', async (req,res,next) => {
  try {
    const token = req.cookies?.ss_token;
    if (!token) return res.status(401).json({ error:'Not signed in.' });
    let payload; try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch { return res.status(401).json({error:'Session expired.'}); }
    const [rows] = await pool.execute('SELECT id,name,email FROM users WHERE id=?',[payload.sub]);
    if (!rows.length) return res.status(401).json({error:'Account not found.'});
    res.json({user:rows[0]});
  } catch(e) { next(e); }
});
module.exports = router;
