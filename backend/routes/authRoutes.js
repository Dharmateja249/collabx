const express = require('express');
const router  = express.Router();
const { register, login, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Bound memory and limit repeated credential attempts per IP.
const attempts = new Map();
const windowMs = 15 * 60 * 1000;
const limiter = (req,res,next) => {
  const now=Date.now();
  for(const [key,value] of attempts) if(value.until<=now) attempts.delete(key);
  const key=req.ip;
  let entry=attempts.get(key);
  if(!entry){
    if(attempts.size>=10000)return res.status(503).json({message:'Authentication temporarily busy'});
    entry={count:0,until:now+windowMs};attempts.set(key,entry);
  }
  if(++entry.count>20){
    res.set('Retry-After',String(Math.ceil((entry.until-now)/1000)));
    return res.status(429).json({message:'Too many authentication attempts. Try again later.'});
  }
  next();
};
// POST /api/auth/register
router.post('/register', limiter, register);

// POST /api/auth/login
router.post('/login', limiter, login);
router.post('/demo', limiter, require('../controllers/demoController').demo);

// GET /api/auth/me  (protected)
router.get('/me', protect, getMe);
router.post('/logout',protect,logout);

module.exports = router;
