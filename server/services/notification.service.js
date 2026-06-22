import nodemailer from 'nodemailer';
import User from '../models/User.js';
import Bidder from '../models/Bidder.js';
import Tender from '../models/Tender.js';

class NotificationService {
 constructor() {
    // Only create transporter if SMTP credentials are set
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      this.emailEnabled = true;
      console.log('📧 Email notifications enabled');
    } else {
      this.emailEnabled = false;
      console.log('⚠️ Email notifications disabled - SMTP not configured');
    }
  }
  /**
   * Notify all registered bidders when a new tender is published
   */
  async notifyBiddersNewTender(tenderId) {
    // Skip if email not enabled
    if (!this.emailEnabled) {
      console.log('⚠️ Email not configured, skipping notifications');
      return { notified: 0, message: 'Email not configured - notification skipped' };
    }

    try {
      const tender = await Tender.findById(tenderId)
        .populate('createdBy', 'fullName email')
        .select('tenderNumber title department category items timeline');

      if (!tender) {
        return { notified: 0, message: 'Tender not found' };
      }

      // Get all active bidders
      const bidders = await Bidder.find({ 
        status: 'ACTIVE',
        'primaryContact.email': { $exists: true, $ne: '' }
      }).select('companyName primaryContact categories');

      // Also get users with BIDDER role
      const bidderUsers = await User.find({
        role: 'BIDDER',
        isActive: true,
        email: { $exists: true, $ne: '' }
      }).select('email fullName');

      const allRecipients = new Set();
      bidders.forEach(bidder => {
        if (bidder.primaryContact?.email) allRecipients.add(bidder.primaryContact.email);
      });
      bidderUsers.forEach(user => {
        if (user.email) allRecipients.add(user.email);
      });

      const recipientList = [...allRecipients];

      if (recipientList.length === 0) {
        return { notified: 0, message: 'No bidder emails available' };
      }

      // Build email content
      const itemsList = (tender.items || []).map(item => 
        `• ${item.itemName} (${item.itemCode}) - Qty: ${item.quantity} ${item.unit}`
      ).join('\n') || 'See tender for details';

      const mailOptions = {
        from: `"Hospital Procurement" <${process.env.EMAIL_FROM || 'noreply@hospital.com'}>`,
        bcc: recipientList,
        subject: `📢 New Tender: ${tender.tenderNumber} - ${tender.title}`,
        html: `
          <h2>New Tender Published</h2>
          <h3>${tender.title}</h3>
          <p><strong>Tender Number:</strong> ${tender.tenderNumber}</p>
          <p><strong>Department:</strong> ${tender.department}</p>
          <p><strong>Deadline:</strong> ${new Date(tender.timeline?.submissionDeadline).toLocaleDateString()}</p>
          <h4>Items:</h4>
          <pre>${itemsList}</pre>
          <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/tenders/${tender._id}">View Tender</a>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Sent notifications to ${recipientList.length} bidders`);

      return { notified: recipientList.length, message: `Sent to ${recipientList.length} bidders` };

    } catch (error) {
      console.error('❌ Notification error:', error.message);
      return { notified: 0, message: error.message, error: true };
    }
  }

  /**
   * Send notification to a specific winner
   */
  async notifyWinner(winnerData, tenderData) {
    try {
      const mailOptions = {
        from: `"Hospital Procurement" <${process.env.EMAIL_FROM || 'noreply@hospital.com'}>`,
        to: winnerData.email,
        subject: `🏆 Congratulations! You won: ${tenderData.tenderNumber}`,
        html: `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 20px; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">🏆 Award Notification</h1>
            </div>
            <div style="background: white; padding: 25px; border: 1px solid #e5e7eb; border-radius: 0 0 10px 10px;">
              <h2>Congratulations ${winnerData.bidderName}!</h2>
              <p>You have been awarded items from tender <strong>${tenderData.tenderNumber}</strong>.</p>
              <p>Total Award: <strong>$${winnerData.awardValue?.toLocaleString()}</strong></p>
            </div>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      return { success: true, message: 'Winner notified' };
    } catch (error) {
      console.error('Winner notification error:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Send notification to committee members when evaluation starts
   */
  async notifyCommitteeEvaluationStarted(tenderId) {
    try {
      const tender = await Tender.findById(tenderId)
        .populate('committeeMembers.user', 'email fullName')
        .select('tenderNumber title committeeMembers');

      if (!tender) return;

      const committeeEmails = tender.committeeMembers
        .filter(m => m.user?.email)
        .map(m => m.user.email);

      if (committeeEmails.length === 0) return;

      const mailOptions = {
        from: `"Hospital Procurement" <${process.env.EMAIL_FROM || 'noreply@hospital.com'}>`,
        bcc: committeeEmails,
        subject: `📋 Evaluation Started: ${tender.tenderNumber}`,
        html: `<h2>Evaluation has started for ${tender.title}</h2><p>Please review and cast your vote.</p>`
      };

      await this.transporter.sendMail(mailOptions);
      return { notified: committeeEmails.length };
    } catch (error) {
      console.error('Committee notification error:', error);
      return { notified: 0, error: true };
    }
  }
  async sendBidConfirmation(email, data) {
  if (!this.emailEnabled) return;
  
  try {
    await this.transporter.sendMail({
      from: `"Hospital Procurement" <${process.env.EMAIL_FROM || 'noreply@hospital.com'}>`,
      to: email,
      subject: `✅ Bid Confirmed: ${data.bidNumber} - ${data.tenderTitle}`,
      html: `
        <h2>Bid Submitted Successfully!</h2>
        <p>Dear ${data.bidderName},</p>
        <p>Your bid has been received for:</p>
        <h3>${data.tenderTitle} (${data.tenderNumber})</h3>
        <p><strong>Bid Number:</strong> ${data.bidNumber}</p>
        <p><strong>Total Value:</strong> $${data.totalValue?.toLocaleString()}</p>
        <p><strong>Items:</strong> ${data.itemsCount}</p>
        <p><strong>Submitted:</strong> ${new Date(data.submittedAt).toLocaleString()}</p>
        <p>We will notify you of the evaluation results.</p>
      `
    });
  } catch (error) {
    console.error('Confirmation email error:', error);
  }
}
}

// Export singleton
const notificationService = new NotificationService();
export default notificationService;

