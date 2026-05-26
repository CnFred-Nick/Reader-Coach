const router = require('express').Router();

router.get('/', (req, res) => {
  res.json({
    ok: true,
    provider: 'edge-tts',
    time: Date.now(),
  });
});

module.exports = router;
