const router = require('express').Router();
const pool = require('../db');
const cycles = ['weekly','monthly','quarterly','half-yearly','yearly'];
const categories = ['Entertainment','Music','Work','Shopping','Education','Cloud Storage','Other'];
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;

router.get('/', async (req,res,next) => {
  try {
    const [rows] = await pool.execute('SELECT id,name,category,amount,currency,billing_cycle,DATE_FORMAT(next_billing_date,"%Y-%m-%d") AS next_billing_date,website,notes,status FROM subscriptions WHERE user_id=? ORDER BY next_billing_date ASC',[req.user.id]);
    res.json(rows);
  } catch(e) { next(e); }
});
router.post('/', async (req,res,next) => {
  try {
    const b=req.body, name=String(b.name||'').trim(), amount=Number(b.amount), date=String(b.next_billing_date||'');
    if(name.length<2||name.length>100) return res.status(400).json({error:'Subscription name must be 2–100 characters.'});
    if(!Number.isFinite(amount)||amount<=0||amount>999999999) return res.status(400).json({error:'Enter a valid amount greater than zero.'});
    if(!validDate(date)) return res.status(400).json({error:'Choose a valid billing date.'});
    if(!cycles.includes(b.billing_cycle)) return res.status(400).json({error:'Choose a valid billing cycle.'});
    const category=categories.includes(b.category)?b.category:'Other';
    const website=String(b.website||'').trim();
    if(website && (!/^https?:\/\/.+/i.test(website)||website.length>255)) return res.status(400).json({error:'Website must start with http:// or https://.'});
    const notes=String(b.notes||'').trim().slice(0,500);
    const [r]=await pool.execute('INSERT INTO subscriptions (user_id,name,category,amount,currency,billing_cycle,next_billing_date,website,notes) VALUES (?,?,?,?,?,?,?,?,?)',[req.user.id,name,category,amount,'INR',b.billing_cycle,date,website||null,notes||null]);
    res.status(201).json({id:r.insertId,ok:true});
  } catch(e) { next(e); }
});
router.put('/:id', async (req,res,next) => {
  try {
    const b=req.body, amount=Number(b.amount), date=String(b.next_billing_date||''), name=String(b.name||'').trim();
    if(!/^\d+$/.test(req.params.id)||name.length<2||name.length>100||!Number.isFinite(amount)||amount<=0||!validDate(date)||!cycles.includes(b.billing_cycle)) return res.status(400).json({error:'Check the subscription details and try again.'});
    const category=categories.includes(b.category)?b.category:'Other', website=String(b.website||'').trim();
    if(website && !/^https?:\/\/.+/i.test(website)) return res.status(400).json({error:'Website must start with http:// or https://.'});
    const [r]=await pool.execute('UPDATE subscriptions SET name=?,category=?,amount=?,billing_cycle=?,next_billing_date=?,website=?,notes=? WHERE id=? AND user_id=?',[name,category,amount,b.billing_cycle,date,website||null,String(b.notes||'').trim().slice(0,500)||null,req.params.id,req.user.id]);
    if(!r.affectedRows) return res.status(404).json({error:'Subscription not found.'});
    res.json({ok:true});
  } catch(e) { next(e); }
});
router.patch('/:id/status', async (req,res,next) => {
  try {
    if(!['active','paused','cancelled'].includes(req.body.status)) return res.status(400).json({error:'Invalid status.'});
    const [r]=await pool.execute('UPDATE subscriptions SET status=? WHERE id=? AND user_id=?',[req.body.status,req.params.id,req.user.id]);
    if(!r.affectedRows) return res.status(404).json({error:'Subscription not found.'});
    res.json({ok:true});
  } catch(e) { next(e); }
});
router.delete('/:id', async (req,res,next) => {
  try {
    const [r]=await pool.execute('DELETE FROM subscriptions WHERE id=? AND user_id=?',[req.params.id,req.user.id]);
    if(!r.affectedRows) return res.status(404).json({error:'Subscription not found.'});
    res.json({ok:true});
  } catch(e) { next(e); }
});
module.exports=router;
