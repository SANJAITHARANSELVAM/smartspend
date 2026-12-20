const router=require('express').Router();
const pool=require('../db');
router.get('/',async(req,res,next)=>{try{const [r]=await pool.execute('SELECT monthly_budget,reminder_email,reminder_sms,phone FROM settings WHERE user_id=?',[req.user.id]);res.json(r[0]||{});}catch(e){next(e);}});
router.put('/',async(req,res,next)=>{try{const budget=Number(req.body.monthly_budget||0),phone=String(req.body.phone||'').trim();if(!Number.isFinite(budget)||budget<0||budget>999999999)return res.status(400).json({error:'Enter a valid budget.'});if(phone&&!/^\+[1-9]\d{7,14}$/.test(phone))return res.status(400).json({error:'Use international phone format, e.g. +919876543210.'});await pool.execute('UPDATE settings SET monthly_budget=?,reminder_email=?,reminder_sms=?,phone=? WHERE user_id=?',[budget,req.body.reminder_email?1:0,req.body.reminder_sms?1:0,phone||null,req.user.id]);res.json({ok:true});}catch(e){next(e);}});
module.exports=router;
