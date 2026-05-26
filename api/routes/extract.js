// Follow Me · /api/extract
// 接收 { url }，抓取网页 HTML 后用 Readability 提取正文，返回纯文本
const router    = require('express').Router();
const rateLimit = require('express-rate-limit');
const { JSDOM }      = require('jsdom');
const { Readability } = require('@mozilla/readability');

// 抓取限流：每 IP 每分钟 10 次
router.use(rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: '抓取请求太频繁，请稍后再试' },
}));

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
                   '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

router.post('/', async (req, res) => {
  const { url } = req.body || {};

  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: '请输入合法的 http(s) URL' });
  }
  if (url.length > 2048) {
    return res.status(400).json({ error: 'URL 过长' });
  }

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html,application/xhtml+xml' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });

    if (!r.ok) {
      return res.status(502).json({ error: `网页返回 ${r.status}` });
    }

    const ct = r.headers.get('content-type') || '';
    if (!/text\/html|application\/xhtml/.test(ct)) {
      return res.status(415).json({ error: '该链接不是 HTML 网页' });
    }

    const html = await r.text();
    const dom  = new JSDOM(html, { url });
    const article = new Readability(dom.window.document).parse();

    if (!article || !article.textContent || article.textContent.trim().length < 80) {
      return res.status(422).json({ error: '无法从该网页提取正文（可能是付费墙、登录墙或纯图片页）' });
    }

    // 规范化：去掉多余空行，相邻段落保留分隔
    const text = article.textContent
      .split(/\n+/)
      .map(s => s.trim())
      .filter(Boolean)
      .join('\n\n');

    res.json({
      title:    article.title    || '',
      byline:   article.byline   || '',
      siteName: article.siteName || '',
      length:   article.length   || text.length,
      excerpt:  article.excerpt  || '',
      content:  text,
    });

  } catch (err) {
    console.error('[Extract] error:', err.message);
    const msg = err.name === 'TimeoutError' ? '抓取超时（15 秒）'
              : err.code === 'ENOTFOUND' ? '域名无法解析'
              : '抓取失败';
    res.status(502).json({ error: msg + '：' + err.message });
  }
});

module.exports = router;
