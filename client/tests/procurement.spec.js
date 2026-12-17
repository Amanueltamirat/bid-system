import { test, expect } from '@playwright/test';


test.describe('Procurement E2E Flow', () => {

  test.beforeEach(async ({ page }) => {
    console.log('⏳ Step 1: Going to login page...');
    await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'domcontentloaded' });
    
    console.log('⏳ Step 2: Filling credentials...');
    // 👈 MAKE SURE THESE MATCH YOUR DB
    await page.locator('input[name="email"], input[type="email"], #email').first().fill('admin@hospital.com'); 
    await page.locator('input[name="password"], input[type="password"], #password').first().fill('Admin123!')

    // await page.locator('input[type="email"]').fill('admin@test.com'); 
    // await page.locator('input[type="password"]').fill('Password123!');
    
    console.log('⏳ Step 3: Clicking Login...');
    await page.locator('button[type="submit"]').click();

    console.log('⏳ Step 4: Waiting for dashboard redirect...');
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.locator('h1')).toContainText('Welcome back', { ignoreCase: true });
    console.log('✅ Step 5 Done: Successfully logged in!');
  });

  test('Admin can navigate to Tenders and Create a new Tender', async ({ page }) => {
    console.log('⏳ Step 6: Clicking Tenders link...');
    await page.getByRole('link', { name: 'Tenders', exact: true }).click();
    await page.waitForURL('**/tenders');
    
    console.log('⏳ Step 7: Clicking Create Tender button...');
    await page.getByRole('link', { name: /Create Tender/i }).first().click();
    await page.waitForURL('**/tenders/create');
    console.log('✅ Step 8 Done: Navigated to Create Tender form!');

    const uniqueTitle = `E2E Test Tender ${Date.now()}`;

    // ==========================================
    // STEP 1: Basic Information
    // ==========================================
    console.log('⏳ Filling Step 1: Basic Information...');
    await page.locator('input[name="title"]').fill(uniqueTitle);
    
    // Select a department from the dropdown
    await page.locator('select[name="department"]').selectOption({ index: 1 }); // Selects the first available dept
    
    // Click Next
    await page.getByRole('button', { name: /Next/i }).click();
    
    // ==========================================
    // STEP 2: Items & Specifications
    // ==========================================
    console.log('⏳ Filling Step 2: Items...');
    // The form automatically appends 1 default item, we just need to fill its required fields
    await page.locator('input[name="items.0.itemCode"]').fill('MASK-001'); 
    await page.locator('input[name="items.0.itemName"]').fill('Surgical Masks');
    await page.locator('input[name="items.0.quantity"]').fill('100');
    
    // Click Next
    await page.getByRole('button', { name: /Next/i }).click();

    // ==========================================
    // STEP 3: Evaluation Criteria
    // ==========================================
    console.log('⏳ Skipping Step 3 (Defaults sum to 100%)...');
    // Defaults are 40, 40, 10, 10, which sums to 100. Just click Next.
    await page.getByRole('button', { name: /Next/i }).click();

    // ==========================================
    // STEP 4: Timeline & Documents
    // ==========================================
    console.log('⏳ Submitting on Step 4...');
    // The submit button is now visible!
    // await page.locator('button[type="submit"]', { hasText: 'Create Tender' }).click();
     await page.locator('button[type="submit"]').click({ force: true, noWaitAfter: true });

    // ==========================================
    // VERIFY SUCCESS
    // ==========================================
    console.log('⏳ Verifying success...');
    // Wait for the success toast
     await page.waitForURL(/\/tenders\/[a-zA-Z0-9]+/, { timeout: 15000 });
    console.log('✅ Redirected to Tender Details page.');


    // Wait for redirect to the Tender Details page (navigates to /tenders/:id)
     await expect(page.locator('h1, h2, h3, p').filter({ hasText: uniqueTitle }).first()).toBeVisible({ timeout: 10000 });
    
    console.log('🎉 TEST PASSED: Tender was created successfully and is visible!');
  });
  

});