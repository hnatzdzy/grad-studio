# Probe API

| Method | Path | Roles | File |
| --- | --- | --- | --- |
| POST | /api/auth/login | anyone | README.md |
| GET | /api/bookings/:code | customer | probe.md |
| GET | /api/previews/:photoId | customer | probe.md |
| GET | /api/bookings/:code/calendar | customer | probe.md |

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "linh@gradstudio.test", "password": "demo-pass" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "token": "…", "user": { "id": "u-linh", "role": "customer" } }
```
