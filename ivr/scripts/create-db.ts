// Database creation script
import 'dotenv/config';
import { Client } from 'pg';

// Parse DATABASE_URL from .env file
function parseDatabaseUrl(url: string) {
  const regex = /postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/;
  const match = url.match(regex);
  
  if (!match) {
    throw new Error('Invalid DATABASE_URL format');
  }
  
  return {
    user: match[1],
    password: match[2],
    host: match[3],
    port: parseInt(match[4]),
    database: match[5],
  };
}

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('✗ DATABASE_URL not found in .env file');
  process.exit(1);
}

const dbConfig = parseDatabaseUrl(DATABASE_URL);
const DB_NAME = dbConfig.database;

async function createDatabaseIfNotExists() {
  // Connect to default 'postgres' database to check if our database exists
  const client = new Client({
    user: dbConfig.user,
    password: dbConfig.password,
    host: dbConfig.host,
    port: dbConfig.port,
    database: 'postgres',
  });

  try {
    await client.connect();
    console.log('✓ Connected to PostgreSQL server');

    // Check if database exists
    const result = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [DB_NAME]
    );

    if (result.rows.length === 0) {
      // Database doesn't exist, create it
      console.log(`Creating database '${DB_NAME}'...`);
      await client.query(`CREATE DATABASE ${DB_NAME}`);
      console.log(`✓ Database '${DB_NAME}' created successfully`);
    } else {
      console.log(`✓ Database '${DB_NAME}' already exists`);
    }

    await client.end();
    return true;
  } catch (error) {
    const err = error as { message: string; code?: string };
    console.error('✗ Error:', err.message);
    
    if (err.code === 'ECONNREFUSED') {
      console.error('\nPostgreSQL server is not running on localhost:5432');
      console.error('Please start PostgreSQL or update the connection config.');
    } else if (err.code === '28P01') {
      console.error('\nAuthentication failed. Please check your PostgreSQL credentials.');
      console.error('Update the password in this script or your .env file.');
    }
    
    process.exit(1);
  }
}

// Test database connection
async function testConnection() {
  const client = new Client({
    user: dbConfig.user,
    password: dbConfig.password,
    host: dbConfig.host,
    port: dbConfig.port,
    database: DB_NAME,
  });

  try {
    await client.connect();
    console.log(`✓ Successfully connected to database '${DB_NAME}'`);
    await client.end();
    return true;
  } catch (error) {
    const err = error as { message: string };
    console.error(`✗ Failed to connect to database '${DB_NAME}':`, err.message);
    return false;
  }
}

// Main execution
(async () => {
  console.log('=== Database Setup ===\n');
  await createDatabaseIfNotExists();
  console.log('\nTesting connection to new database...');
  await testConnection();
  console.log('\n✓ Database setup complete!');
  console.log('\nNext steps:');
  console.log('  1. Run: npm run prisma:migrate');
  console.log('  2. Run: npm run start:dev');
})();
