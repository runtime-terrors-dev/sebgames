# Database Setup Guide - Neon PostgreSQL

This guide will help you set up a PostgreSQL database using Neon Console for your application.

## Step 1: Create a Neon Account and Project

1. Go to [Neon Console](https://console.neon.tech/)
2. Sign up or log in to your account
3. Click **"Create a project"**
4. Fill in the project details:
   - **Project name**: Choose a name (e.g., "sebgames")
   - **Region**: Select the region closest to you or your users
   - **PostgreSQL version**: Use the latest version (recommended)
5. Click **"Create project"**

## Step 2: Get Your Database Connection String

1. Once your project is created, you'll be taken to the project dashboard
2. Look for the **"Connection string"** section
3. Neon provides two types of connection strings:
   - **Direct connection** (recommended for migrations): `postgresql://username:password@hostname.neon.tech/dbname?sslmode=require`
   - **Pooled connection** (for application use): `postgresql://username:password@hostname-pooler.neon.tech/dbname?sslmode=require`
   
4. **For migrations**, use the **direct connection** string (without `-pooler` in the hostname)
5. Click **"Copy"** to copy the connection string
6. You can switch between direct and pooled by clicking the dropdown in the connection string section

## Step 3: Configure Your Environment Variables

1. In your project root, create a `.env` file (if it doesn't exist)
2. Add your database connection string and JWT secret:
   ```env
   DATABASE_URL="postgresql://username:password@hostname.neon.tech/dbname?sslmode=require"
   JWT_SECRET="your-secure-random-secret-key-here"
   ```
   Replace the connection string with the one you copied from Neon.

   **Important Notes:**
   - Keep your `.env` file secure and never commit it to git
   - The connection string includes your password, so treat it as sensitive
   - Neon uses SSL by default, so `?sslmode=require` is already included
   - **JWT_SECRET is required** for authentication to work. Generate a secure random string:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```

## Step 4: Install Dependencies (if not already done)

Make sure you have all dependencies installed:

```bash
npm install
```

## Step 5: Generate Prisma Client

Generate the Prisma Client based on your schema:

```bash
npx prisma generate
```

## Step 6: Run Database Migrations

Create all the database tables by running migrations:

```bash
npx prisma migrate dev --name init
```

This will:
- Create a migration file based on your schema
- Apply the migration to your Neon database
- Generate the Prisma Client

## Step 7: Verify Database Connection

You can verify your database is connected by checking if Prisma can query it:

```bash
npx prisma db pull
```

Or test the connection in your application by running:

```bash
npm run dev
```

## Step 8: (Optional) Seed Initial Data

If you have a seed script, you can run it to populate initial data:

```bash
npm run seed
```

## Additional Neon Features

### Branching (Development/Production)
Neon supports database branching, which is great for:
- Creating separate databases for development and production
- Testing migrations before applying to production
- Creating feature branches for database changes

### Connection Pooling
For production, consider using Neon's connection pooling:
- Go to your project settings in Neon Console
- Enable connection pooling
- Use the pooled connection string (usually includes `-pooler` in the hostname)

### Monitoring
- Monitor your database usage in the Neon dashboard
- Check query performance and connection metrics
- Set up alerts for resource usage

## Troubleshooting

### Connection Issues

**Error: "Can't reach database server"**
- **Use Direct Connection for Migrations**: If you're using a pooled connection string (contains `-pooler`), switch to the direct connection string for running migrations
  - In Neon Console, click the connection string dropdown and select "Direct connection" or "Transaction" mode
  - Pooled connections are great for your application, but migrations work better with direct connections
- Verify your connection string is correct and complete
- Check if your IP is allowed (Neon allows all IPs by default)
- Ensure SSL mode is set to `require` or `prefer`
- Try testing the connection: `npx tsx scripts/check-db-connection.ts`

**Error: "P1000: Authentication failed"**
- Verify your username and password in the connection string
- Check if your database credentials are correct in Neon Console
- You can reset your password in Neon Console if needed

**Error: "P1001: Can't reach database server"**
- Check your internet connection
- Verify the database is active in Neon Console (databases auto-suspend after inactivity)
- If the database is suspended, Neon will automatically resume it, but it may take a few seconds
- Try using the direct connection string instead of pooled

### Migration Issues
- Make sure your schema is valid: `npx prisma validate`
- Check for any syntax errors in your Prisma schema
- Review migration files in `prisma/migrations/`
- If migrations fail, you can reset: `npx prisma migrate reset` (⚠️ This will delete all data!)

### Environment Variables
- Ensure `.env` file is in the project root
- Restart your development server after changing `.env`
- Check that `DATABASE_URL` is spelled correctly
- Make sure there are no extra spaces or quotes around the connection string
- Verify the connection string is on a single line (no line breaks)

## Next Steps

After setting up your database:
1. ✅ Your database is ready to use
2. ✅ All tables are created based on your schema
3. ✅ You can start using Prisma Client in your application
4. ✅ Consider setting up database backups in Neon Console

## Need Help?

- [Neon Documentation](https://neon.tech/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Neon Discord Community](https://discord.gg/neondatabase)

