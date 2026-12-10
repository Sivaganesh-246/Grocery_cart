const dns = require('dns');
const mongoose = require('mongoose');

const COLLECTION_NAME = 'grocery_cart';
const CUSTOMER_COLLECTION_NAME = 'customers';
const LOOPBACK_DNS_SERVERS = new Set(['127.0.0.1', '::1']);
const FALLBACK_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];
const atlasConnection = mongoose.createConnection();

const databases = {
  products: atlasConnection.useDb('Grocery_Products', { useCache: true }),
  orders: atlasConnection.useDb('Grocery_Orders', { useCache: true }),
  reviews: atlasConnection.useDb('Grocery_Reviews', { useCache: true }),
  customers: atlasConnection.useDb('Grocery_Customers', { useCache: true }),
};

async function ensureCollection(connection, collectionName) {
  const exists = await connection.db
    .listCollections({ name: collectionName }, { nameOnly: true })
    .hasNext();

  if (!exists) {
    try {
      await connection.db.createCollection(collectionName);
    } catch (error) {
      if (error.code !== 48) throw error;
    }
  }
}

async function connectDatabases(uri) {
  if (!uri || uri.includes('<') || uri.includes('>')) {
    throw new Error('Set MONGODB_URI in backend/.env to your MongoDB Atlas connection string.');
  }

  // Node's c-ares resolver falls back to 127.0.0.1 on some Windows setups, breaking mongodb+srv lookups.
  const dnsServers = dns.getServers();
  if (dnsServers.length === 0 || dnsServers.every(server => LOOPBACK_DNS_SERVERS.has(server))) {
    dns.setServers(FALLBACK_DNS_SERVERS);
  }

  await atlasConnection.openUri(uri);
  await Promise.all([
    ...[databases.products, databases.orders, databases.reviews]
      .map(connection => ensureCollection(connection, COLLECTION_NAME)),
    ensureCollection(databases.customers, CUSTOMER_COLLECTION_NAME),
  ]);
}

module.exports = { databases, connectDatabases };
