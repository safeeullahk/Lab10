import 'dotenv/config';

const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
const apiKey = process.env.API_KEY || 'development-key';

async function request(path, options, expectedStatus, label) {
  const response = await fetch(`${base}${path}`, options);
  if (response.status !== expectedStatus) {
    throw new Error(`${label}: expected HTTP ${expectedStatus}, received ${response.status}`);
  }
  const type = response.headers.get('content-type') || '';
  return type.includes('application/json') ? response.json() : response.text();
}

try {
  const home = await request('/', undefined, 200, 'Storefront home');
  if (!home.includes('Form') || !home.includes('Field')) throw new Error('Storefront home page did not render.');
  console.log('✓ Original LAB9 storefront home page');

  const storefrontScript = await request('/app.js', undefined, 200, 'Storefront interactions script');
  for (const feature of ['data-view', 'data-add', 'renderCartPage', 'renderCheckoutPage', 'renderConfirmationPage']) {
    if (!storefrontScript.includes(feature)) throw new Error(`Storefront interaction missing: ${feature}`);
  }
  console.log('✓ Product details, add-to-cart, cart, checkout and confirmation interactions');


  const bootstrapCss = await request('/assets/bootstrap/bootstrap.min.css', undefined, 200, 'Bootstrap stylesheet');
  if (!bootstrapCss.includes('.container') || !bootstrapCss.includes('.row')) {
    throw new Error('Bootstrap stylesheet was not served correctly.');
  }
  console.log('✓ Bootstrap stylesheet and responsive grid');

  for (const page of ['/cart.html', '/checkout.html', '/confirmation.html', '/login.html', '/signup.html']) {
    await request(page, undefined, 200, `Storefront page ${page}`);
  }
  console.log('✓ Cart, checkout, confirmation, login and signup pages');

  const testEmail = `lab10-${Date.now()}@example.test`;
  const signupResponse = await fetch(`${base}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'LAB10 Smoke Test', email: testEmail, password: 'smoke-test-password' }),
  });
  if (signupResponse.status !== 201) throw new Error(`Signup failed: HTTP ${signupResponse.status}`);
  const signupPayload = await signupResponse.json();
  if (!signupPayload.success || signupPayload.data.account.email !== testEmail) throw new Error('Signup response is invalid.');
  const cookie = signupResponse.headers.get('set-cookie')?.split(';')[0];
  if (!cookie || !signupResponse.headers.get('set-cookie')?.includes('HttpOnly')) throw new Error('Signup did not issue an HttpOnly session cookie.');

  const meResponse = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
  if (meResponse.status !== 200) throw new Error('The authenticated session could not be read.');

  const logoutResponse = await fetch(`${base}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  if (logoutResponse.status !== 201) throw new Error('Logout failed.');
  const expiredSession = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
  if (expiredSession.status !== 401) throw new Error('Logout did not invalidate the session.');

  const loginResponse = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: 'smoke-test-password' }),
  });
  if (loginResponse.status !== 201 || !(await loginResponse.json()).success) throw new Error('Login failed after signup.');
  console.log('✓ Signup, login, HttpOnly session, current user and logout');

  const health = await request('/api/health', undefined, 200, 'Health');
  if (!health.success || health.data.status !== 'ok') throw new Error('Health endpoint response is invalid.');
  console.log('✓ Public health endpoint');

  const denied = await request('/api/pipeline', undefined, 401, 'API-key guard');
  if (denied.success !== false || denied.error.statusCode !== 401) throw new Error('API-key guard did not reject missing credentials.');
  console.log('✓ API-key guard rejects missing credentials');

  const allowed = await request('/api/pipeline', { headers: { 'x-api-key': apiKey } }, 200, 'Protected pipeline');
  if (!allowed.success || !allowed.data.stages) throw new Error('Protected pipeline response is invalid.');
  console.log('✓ Authenticated request-pipeline endpoint');

  const products = await request('/api/products', undefined, 200, 'Products');
  if (!products.success || !Array.isArray(products.data) || products.data.length !== 4) throw new Error('The original four-product catalogue was not returned.');
  console.log('✓ Original LAB9 product catalogue (4 products)');
  console.log('\nLAB10 checks passed.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}