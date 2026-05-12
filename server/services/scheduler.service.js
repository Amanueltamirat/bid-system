import cron from 'node-cron';
import AutoAwardService from './autoAward.service.js';

export const initializeScheduledTasks = () => {
  console.log('📅 Initializing scheduled tasks...');

  // Run every hour - check for expired tenders
  cron.schedule('0 * * * *', async () => {
    console.log('🕐 Running auto-award check...');
    try {
      const result = await AutoAwardService.processExpiredTenders();
      console.log('✅ Auto-award complete:', result);
    } catch (error) {
      console.error('❌ Auto-award failed:', error);
    }
  });

  // Also run every day at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('🌙 Midnight auto-award check...');
    try {
      await AutoAwardService.processExpiredTenders();
    } catch (error) {
      console.error('❌ Midnight auto-award failed:', error);
    }
  });

  console.log('✅ Scheduled tasks initialized');
};