# TLS / SSL Certificate Mount Directory

This directory (`./project-resources/nginx/ssl/`) is mounted read-only into `/etc/nginx/ssl/` by `docker-compose.production.yml`.

## Required Files Before Starting Production Stack

When deploying publicly on your chosen domain and hosting provider, place real CA-issued certificates here:
- `fullchain.pem` — Server certificate + intermediate CA chain
- `privkey.pem` — Private key (restrict host permissions: `chmod 600 privkey.pem`)

> **Do NOT commit `.pem`, `.key`, or `.crt` files to Git.** They are excluded by `.gitignore`.
> No self-signed or real certificates have been placed here during local deployment preparation.
