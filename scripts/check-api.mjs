import 'dotenv/config';

const baseUrl = (process.env.API_BASE_URL ?? 'http://localhost:3000/api').replace(/\/$/, '');
const apiKey = process.env.API_KEY ?? 'development-key';

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json().catch(() => null);
  return { response, body };
}

async function main() {
  console.log(`Checking LAB10 API at ${baseUrl}`);

  const health = await request('/health');
  if (!health.response.ok) {
    throw new Error(`Health check failed: HTTP ${health.response.status} ${JSON.stringify(health.body)}`);
  }
  console.log('✓ Public health endpoint responded successfully');

  const unauthorized = await request('/products');
  if (unauthorized.response.status !== 401) {
    throw new Error(`Expected unauthenticated products request to return 401; received ${unauthorized.response.status}`);
  }
  console.log('✓ API-key guard rejects requests without a key');

  const products = await request('/products', {
    headers: { 'x-api-key': apiKey },
  });
  if (!products.response.ok) {
    throw new Error(`Authenticated products request failed: HTTP ${products.response.status} ${JSON.stringify(products.body)}`);
  }
  console.log('✓ Authenticated Products endpoint responded successfully');
  console.log(JSON.stringify(products.body, null, 2));
  console.log('\nLAB10 API checks passed.');
}

main().catch((error) => {
  console.error('\nLAB10 API check failed.');
  console.error(error.message);
  console.error('Make sure the API is running with: npm run start:dev');
  process.exitCode = 1;
});
