# The Life Archive

1. In pgAdmin, create a database named `life_archive`, open Query Tool and run `backend/schema.sql`, then `backend/features.sql`.
2. In php.ini enable `extension=pdo_pgsql` and `extension=fileinfo`.
3. PowerShell, in `backend`: `$env:DB_PASS="your-password"; php -S localhost:8001 index.php`
4. In `frontend`: `npm install` then `npm run dev`, and open http://localhost:5173
   Back up both the database and `backend/uploads`. There is no login, so keep it on your own computer.
