import re, sys, pathlib
d = pathlib.Path(sys.argv[1])
subs = [
 (r"planted\('total-ignores-qty'\) \? price : price \* line\.qty", "price * line.qty"),
 (r"\n\s*if \(planted\('format-drops-cents'\)\)[^\n]*", ""),
 (r"planted\('welcome-wrong-recipient'\) \? 'hello@shop\.test' : user\.email", "user.email"),
 (r"planted\('invite-ttl-days'\) \? INVITE_TTL_MS \* 24 : INVITE_TTL_MS", "INVITE_TTL_MS"),
 (r"\n\s*if \(planted\('invite-expiry-inclusive'\)\)[^\n]*", ""),
 (r"\n\s*if \(planted\('welcome-on-duplicate'\)\)[^\n]*", ""),
 (r"planted\('charge-random-key'\) \? crypto\.randomUUID\(\) : (`order-\$\{requestId\}`)", r"\1"),
 (r" && !planted\('order-saved-on-decline'\)", ""),
 (r"\n    if \(planted\('decline-calls-network'\)\) \{.*?\n    \}", ""),
 (r"\n  if \(result\.status !== 'succeeded'\) \{\n    res\.status\(402\)\.json\(\{ error: 'payment declined' \}\);\n    return;\n  \}\n  res\.status\(201\)", "\n  res.status(201)"),
 (r"planted\('invite-reusable'\)\s*\?\s*'[^']*'\s*:\s*('[^']*')", r"\1"),
 (r"import \{ planted \} from './bugs\.ts';\n", ""),
 (r"\n  const ttl = INVITE_TTL_MS;\n  return \{ token: randomBytes\(16\)\.toString\('hex'\), expiresAt: new Date\(now \+ ttl\) \};", "\n  return { token: randomBytes(16).toString('hex'), expiresAt: new Date(now + INVITE_TTL_MS) };"),
]
for f in d.glob('*.ts'):
  s = f.read_text()
  for a, b in subs: s = re.sub(a, b, s, flags=re.S)
  f.write_text(s)
(d/'bugs.ts').unlink()
