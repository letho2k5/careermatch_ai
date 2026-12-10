# Backend security review

Login is limited to 10 requests per IP per minute and refresh to 60 per IP per
minute. Account recovery and registration retain their existing limit of 10 per
minute. Limits are process-local, so a shared rate limiter is required for
multiple replicas; deployments behind a reverse proxy must configure trusted proxy
addresses carefully. Shared networks may also share a limit.

The global exception filter returns a generic message for server errors and logs
only a generic event, avoiding error details such as SQL and paths. Client errors
retain their HTTP status and validation messages. Security headers prevent MIME
sniffing and framing and restrict referrer and permission exposure. The CV upload
accepts one file without extra multipart fields and retains the existing size and
content validation.

Known limitations: duplicate registration currently returns HTTP 409 while a new
registration returns account details and HTTP 201. This permits account
enumeration. Removing that distinction requires a deliberately coordinated API
contract and client change. The current rate limiting is not distributed. See
`career-integration-verification.md` for the unresolved PostgreSQL driver
deprecation warning and its observed stack.
