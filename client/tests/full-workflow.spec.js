import { test, expect } from '@playwright/test';

test.describe('Full Procurement Lifecycle', () => {

  // Set a longer timeout because this is a massive, multi-user test
  test.setTimeout(120000); 

  const adminEmail = 'admin@hospital.com';
  const adminPass = 'Admin123!';
  const bidderEmail = 'bidder@medtech.com';
  const bidderPass = 'Bidder123!';

 
  

  const login = async (page, email, pass) => {
    await page.goto('http://127.0.0.1:5173/login');
    await page.locator('input[type="email"], input[name="email"]').fill(email);
    await page.locator('input[type="password"], input[name="password"]').fill(pass);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL('**/dashboard');
  };

  const logout = async (page) => {
    // Click the logout button in the sidebar footer
    await page.locator('button[title="Logout"]').click();
    await page.waitForURL('**/login');
  };

  test('Admin -> Bidder -> Evaluation -> Award', async ({ page }) => {
    const uniqueTitle = `Lifecycle Test ${Date.now()}`;

    // ==========================================
    // PHASE 1: ADMIN CREATES & PUBLISHES TENDER
    // ==========================================
    console.log('⏳ Phase 1: Admin creating tender...');
    await login(page, adminEmail, adminPass);
    
    await page.getByRole('link', { name: 'Tenders', exact: true }).click();
    await page.getByRole('link', { name: /Create Tender/i }).first().click();
    
    await page.locator('input[name="title"]').fill(uniqueTitle);
    await page.locator('select[name="department"]').selectOption({ index: 1 });
    await page.getByRole('button', { name: /Next/i }).click();
    
    await page.waitForSelector('text=Items & Specifications');
    await page.locator('input[name="items.0.itemCode"]').fill('TEST-001');
    await page.locator('input[name="items.0.itemName"]').fill('Test Medical Item');
    await page.locator('input[name="items.0.quantity"]').fill('10');
    await page.getByRole('button', { name: /Next/i }).click();
    
    await page.waitForSelector('text=Evaluation Criteria');
    await page.getByRole('button', { name: /Next/i }).click();
    await page.waitForSelector('text=Timeline & Documents');
    await page.locator('button[type="submit"]').click({ force: true, noWaitAfter: true });

    await page.waitForURL(/\/tenders\/[a-zA-Z0-9]+/);
    const tenderUrl = page.url(); 
    console.log('✅ Tender created at:', tenderUrl);

   
        // 👇 PUBLISH THE TENDER (Robust version)
    console.log('⏳ Admin publishing the tender...');
    await page.waitForLoadState('networkidle');
    
    // 1. Click the main "Publish" button on the page
    await page.getByRole('button', { name: 'Publish', exact: true }).first().click();
    
    // 2. Wait a moment for the modal to animate in, then click the confirm button
    await page.waitForTimeout(500); 
    await page.locator('button').filter({ hasText: 'Publish' }).last().click();
    
    // 3. Wait for the backend to update and the UI to reflect it
    // We wait for the text "Published" to appear (since the badge changes from Draft to Published)
    await page.waitForSelector('text=Published', { timeout: 15000 });
    console.log('✅ Tender published successfully!');

    // ==========================================
    // PHASE 2: BIDDER SUBMITS BID
    // ==========================================
    console.log('⏳ Phase 2: Logging out Admin, logging in Bidder...');
    await logout(page);
    await login(page, bidderEmail, bidderPass);

    console.log('⏳ Bidder navigating to Tender...');
    await page.goto(tenderUrl);
    await page.waitForLoadState('networkidle');
    
    console.log('⏳ Bidder clicking Submit Bid...');
    await page.getByRole('button', { name: 'Submit Bid' }).click();
    await page.waitForTimeout(1000); // Wait for the SubmitBidModal to open

    console.log('⏳ Filling out Bid Modal...');
    // Assuming the modal has number inputs for pricing
    const priceInputs = page.locator('input[type="number"]');
    const inputCount = await priceInputs.count();
    for (let i = 0; i < inputCount; i++) {
      await priceInputs.nth(i).fill('100'); // Fill all pricing inputs with 100
    }
    
    // Click the submit button inside the modal
    await page.locator('button').filter({ hasText: /Submit|Confirm|Place Bid/i }).last().click();
    
    await expect(page.locator('.react-hot-toast')).toContainText(/success|submitted/i, { timeout: 15000 });
    console.log('✅ Bid submitted successfully!');

    // ==========================================
    // PHASE 3: ADMIN EVALUATES & AWARDS
    // ==========================================
    console.log('⏳ Phase 3: Logging out Bidder, logging in Admin...');
    await logout(page);
    await login(page, adminEmail, adminPass);

    console.log('⏳ Admin navigating to Tender...');
    await page.goto(tenderUrl);
    await page.waitForLoadState('networkidle');
    
    // 1. Start Evaluation
    console.log('⏳ Starting Evaluation...');
    await page.getByRole('button', { name: 'Start Evaluation' }).click();
    await expect(page.locator('.react-hot-toast')).toContainText(/evaluation started/i, { timeout: 15000 });
    
    // Wait for the UI to update (status becomes UNDER_EVALUATION)
    await page.waitForTimeout(2000);

    // 2. Award the Tender
    console.log('⏳ Awarding the winner...');
    await page.getByRole('button', { name: 'Award', exact: true }).click();
    await page.waitForTimeout(1000); // Wait for modal

    // Select the first radio button (the highest scoring bid)
    await page.locator('input[type="radio"][name="award"]').first().check();
    
    // Click Confirm Award
    await page.getByRole('button', { name: 'Confirm Award' }).click();

    // Verify Award was successful
    await expect(page.locator('.react-hot-toast')).toContainText(/awarded/i, { timeout: 15000 });
    
    console.log('🎉 FULL LIFECYCLE PASSED: Tender Created, Bid Submitted, Evaluated, and Awarded!');
  });
})