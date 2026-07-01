import nodemailer from 'nodemailer';
import User from '../models/User.js';
import Bidder from '../models/Bidder.js';
import Tender from '../models/Tender.js';

class NotificationService {
  constructor() {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      this.emailEnabled = true;
      console.log('📧 Email notifications ENABLED');
    } else {
      this.emailEnabled = false;
      console.log('⚠️ Email notifications DISABLED - SMTP not configured');
    }
  }

  
  // 1. NEW TENDER PUBLISHED - Notify Bidders
  
  async notifyBiddersNewTender(tenderId) {
    if (!this.emailEnabled) {
      console.log('⚠️ Email disabled, skipping tender notification');
      return { notified: 0, message: 'Email not configured' };
    }

    try {
      const tender = await Tender.findById(tenderId)
        .populate('createdBy', 'fullName email')
        .select('tenderNumber title department category items timeline status');

      if (!tender || tender.status !== 'PUBLISHED') {
        return { notified: 0, message: 'Tender not found or not published' };
      }

      // Get all active bidders with emails
      const bidders = await Bidder.find({ 
        status: 'ACTIVE',
        'primaryContact.email': { $exists: true, $ne: '' }
      }).select('companyName primaryContact');

      // Get users with BIDDER role
      const bidderUsers = await User.find({
        role: 'BIDDER',
        isActive: true,
        email: { $exists: true, $ne: '' }
      }).select('email fullName');

      const allRecipients = new Set();
      bidders.forEach(b => { if (b.primaryContact?.email) allRecipients.add(b.primaryContact.email); });
      bidderUsers.forEach(u => { if (u.email) allRecipients.add(u.email); });

      const recipientList = [...allRecipients];
      if (recipientList.length === 0) {
        return { notified: 0, message: 'No bidder emails available' };
      }

      const itemsList = (tender.items || []).map(item => 
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${item.itemName}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity} ${item.unit}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">$${item.estimatedBudget?.toLocaleString()}</td>
        </tr>`
      ).join('');

      const mailOptions = {
        from: `"Hospital Procurement" <${process.env.EMAIL_FROM}>`,
        bcc: recipientList,
        subject: `📢 New Tender Published: ${tender.tenderNumber} - ${tender.title}`,
        html: `
          <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;">
            <div style="background:linear-gradient(135deg,#2563eb,#1d4ed8);padding:25px;border-radius:10px 10px 0 0;">
              <h1 style="color:white;margin:0;font-size:22px;">🏥 New Tender Published</h1>
              <p style="color:#bfdbfe;margin:5px 0 0;">${tender.tenderNumber}</p>
            </div>
            <div style="background:white;padding:25px;border:1px solid #e5e7eb;border-radius:0 0 10px 10px;">
              <h2 style="color:#1e3a8a;margin-top:0;">${tender.title}</h2>
              <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Department:</td><td style="padding:8px;">${tender.department}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Category:</td><td style="padding:8px;">${tender.category}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Deadline:</td><td style="padding:8px;color:#dc2626;font-weight:bold;">${new Date(tender.timeline?.submissionDeadline).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>
              </table>
              <h3 style="color:#1e3a8a;">Items Required:</h3>
              <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                <thead><tr style="background:#f9fafb;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;text-align:center;">Quantity</th><th style="padding:8px;text-align:right;">Budget</th></tr></thead>
                <tbody>${itemsList}</tbody>
              </table>
              <div style="text-align:center;margin-top:25px;">
                <a href="${process.env.CLIENT_URL}/tenders/${tender._id}" style="background:#2563eb;color:white;padding:12px 30px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block;">📋 View Tender & Submit Bid</a>
              </div>
              <p style="color:#9ca3af;font-size:12px;margin-top:20px;text-align:center;">This is an automated notification. Please do not reply.</p>
            </div>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Tender notification sent to ${recipientList.length} bidders`);
      return { notified: recipientList.length, message: `Sent to ${recipientList.length} bidders` };

    } catch (error) {
      console.error('❌ Tender notification error:', error.message);
      return { notified: 0, message: error.message, error: true };
    }
  }


  // 2. BID SUBMITTED - Confirmation to Bidder
 
  async sendBidConfirmation(email, bidData) {
    if (!this.emailEnabled) {
      console.log('⚠️ Email disabled, skipping bid confirmation');
      return { sent: false, message: 'Email not configured' };
    }

    try {
      const mailOptions = {
        from: `"Hospital Procurement" <${process.env.EMAIL_FROM}>`,
        to: email,
        subject: `✅ Bid Confirmed: ${bidData.bidNumber} - ${bidData.tenderTitle}`,
        html: `
          <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;">
            <div style="background:linear-gradient(135deg,#059669,#047857);padding:25px;border-radius:10px 10px 0 0;">
              <h1 style="color:white;margin:0;font-size:22px;">✅ Bid Submitted Successfully</h1>
              <p style="color:#a7f3d0;margin:5px 0 0;">Your bid has been received</p>
            </div>
            <div style="background:white;padding:25px;border:1px solid #e5e7eb;border-radius:0 0 10px 10px;">
              <p>Dear <strong>${bidData.bidderName}</strong>,</p>
              <p>Your bid has been successfully submitted for:</p>
              <h3 style="color:#1e3a8a;">${bidData.tenderTitle}</h3>
              <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Tender Number:</td><td style="padding:8px;">${bidData.tenderNumber}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Bid Number:</td><td style="padding:8px;font-weight:bold;color:#059669;">${bidData.bidNumber}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Total Value:</td><td style="padding:8px;font-weight:bold;font-size:18px;color:#059669;">$${bidData.totalValue?.toLocaleString()}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Items Priced:</td><td style="padding:8px;">${bidData.itemsCount} items</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Submitted:</td><td style="padding:8px;">${new Date(bidData.submittedAt).toLocaleString()}</td></tr>
              </table>
              <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:15px;border-radius:8px;margin-bottom:20px;">
                <p style="margin:0;color:#065f46;"><strong>📊 What happens next?</strong></p>
                <p style="margin:5px 0 0;color:#065f46;">Your bid will be evaluated along with others. We will notify you of the results.</p>
              </div>
              <div style="text-align:center;">
                <a href="${process.env.CLIENT_URL}/tenders/${bidData.tenderId}" style="background:#2563eb;color:white;padding:10px 25px;text-decoration:none;border-radius:8px;font-weight:bold;">View Tender</a>
              </div>
              <p style="color:#9ca3af;font-size:12px;margin-top:20px;text-align:center;">This is an automated confirmation. Please do not reply.</p>
            </div>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Bid confirmation sent to ${email}`);
      return { sent: true, message: 'Confirmation sent' };

    } catch (error) {
      console.error('❌ Bid confirmation error:', error.message);
      return { sent: false, message: error.message };
    }
  }

  
  // 3. TENDER AWARDED - Notify Winner(s)
  
  async notifyWinnersOfAward(tenderId) {
    if (!this.emailEnabled) {
      console.log('⚠️ Email disabled, skipping award notification');
      return { notified: 0, message: 'Email not configured' };
    }

    try {
      const tender = await Tender.findById(tenderId)
        .select('tenderNumber title department awardDetails');

      if (!tender || !tender.awardDetails?.awardedBids?.length) {
        return { notified: 0, message: 'No award data found' };
      }

      let sentCount = 0;

      for (const award of tender.awardDetails.awardedBids) {
        // Find bidder email
        const Bid = (await import('../models/Bid.js')).default;
        const bid = await Bid.findById(award.bid).populate('bidder', 'companyName primaryContact');

        if (!bid?.bidder?.primaryContact?.email) continue;

        const winnerEmail = bid.bidder.primaryContact.email;
        const winnerName = award.bidderName || bid.bidder.companyName;

        const itemsTable = (award.items || []).map(item =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${item.itemName}</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity} ${item.unit}</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">$${item.unitPrice?.toLocaleString()}</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:bold;">$${item.totalPrice?.toLocaleString()}</td>
          </tr>`
        ).join('');

        const mailOptions = {
          from: `"Hospital Procurement" <${process.env.EMAIL_FROM}>`,
          to: winnerEmail,
          subject: `🏆 Congratulations! You Won: ${tender.tenderNumber} - ${tender.title}`,
          html: `
            <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;">
              <div style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:25px;border-radius:10px 10px 0 0;">
                <h1 style="color:white;margin:0;font-size:22px;">🏆 Congratulations!</h1>
                <p style="color:#fef3c7;margin:5px 0 0;">You have been awarded the tender</p>
              </div>
              <div style="background:white;padding:25px;border:1px solid #e5e7eb;border-radius:0 0 10px 10px;">
                <p>Dear <strong>${winnerName}</strong>,</p>
                <p>We are pleased to inform you that your bid has been selected as the winner for:</p>
                <h3 style="color:#1e3a8a;">${tender.title}</h3>
                <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                  <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Tender Number:</td><td style="padding:8px;">${tender.tenderNumber}</td></tr>
                  <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Department:</td><td style="padding:8px;">${tender.department}</td></tr>
                  <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Award Date:</td><td style="padding:8px;">${new Date(tender.awardDetails.awardDate).toLocaleDateString()}</td></tr>
                </table>
                <h3 style="color:#1e3a8a;">Awarded Items:</h3>
                <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                  <thead><tr style="background:#f9fafb;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;text-align:center;">Qty</th><th style="padding:8px;text-align:right;">Unit Price</th><th style="padding:8px;text-align:right;">Total</th></tr></thead>
                  <tbody>${itemsTable}</tbody>
                  <tfoot><tr style="background:#f0fdf4;"><td colspan="3" style="padding:10px;text-align:right;font-weight:bold;">Total Award Value:</td><td style="padding:10px;text-align:right;font-weight:bold;font-size:18px;color:#059669;">$${award.awardValue?.toLocaleString()}</td></tr></tfoot>
                </table>
                <div style="background:#fef3c7;border:1px solid #fcd34d;padding:15px;border-radius:8px;margin-bottom:20px;">
                  <p style="margin:0;color:#92400e;"><strong>📋 Next Steps:</strong></p>
                  <p style="margin:5px 0 0;color:#92400e;">Please contact the procurement department for contract signing and delivery arrangements.</p>
                </div>
                <div style="text-align:center;">
                  <a href="${process.env.CLIENT_URL}/tenders/${tender._id}/winners" style="background:#d97706;color:white;padding:10px 25px;text-decoration:none;border-radius:8px;font-weight:bold;">View Award Details</a>
                </div>
                <p style="color:#9ca3af;font-size:12px;margin-top:20px;text-align:center;">This is an automated notification. Please contact procurement for details.</p>
              </div>
            </div>
          `
        };

        await this.transporter.sendMail(mailOptions);
        sentCount++;
        console.log(`✅ Award notification sent to ${winnerEmail}`);
      }

      return { notified: sentCount, message: `Sent to ${sentCount} winner(s)` };

    } catch (error) {
      console.error('❌ Award notification error:', error.message);
      return { notified: 0, message: error.message };
    }
  }

  
  // 4. BIDDER VERIFIED - Notify Bidder
  
  async notifyBidderVerified(bidderId) {
    if (!this.emailEnabled) {
      console.log('⚠️ Email disabled, skipping verification notification');
      return { sent: false, message: 'Email not configured' };
    }

    try {
      const bidder = await Bidder.findById(bidderId).select('companyName primaryContact status');

      if (!bidder || !bidder.primaryContact?.email) {
        return { sent: false, message: 'Bidder or email not found' };
      }

      if (bidder.status !== 'ACTIVE') {
        return { sent: false, message: 'Bidder is not active' };
      }

      const mailOptions = {
        from: `"Hospital Procurement" <${process.env.EMAIL_FROM}>`,
        to: bidder.primaryContact.email,
        subject: `✅ Account Verified: ${bidder.companyName}`,
        html: `
          <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;">
            <div style="background:linear-gradient(135deg,#059669,#047857);padding:25px;border-radius:10px 10px 0 0;">
              <h1 style="color:white;margin:0;font-size:22px;">✅ Account Verified</h1>
              <p style="color:#a7f3d0;margin:5px 0 0;">Your bidder account has been activated</p>
            </div>
            <div style="background:white;padding:25px;border:1px solid #e5e7eb;border-radius:0 0 10px 10px;">
              <p>Dear <strong>${bidder.primaryContact.name || bidder.companyName}</strong>,</p>
              <p>Your bidder account for <strong>${bidder.companyName}</strong> has been verified and activated.</p>
              <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Company:</td><td style="padding:8px;">${bidder.companyName}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Registration:</td><td style="padding:8px;">${bidder.registrationNumber}</td></tr>
                <tr><td style="padding:8px;color:#6b7280;font-weight:bold;">Status:</td><td style="padding:8px;color:#059669;font-weight:bold;">✅ Active</td></tr>
              </table>
              <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:15px;border-radius:8px;margin-bottom:20px;">
                <p style="margin:0;color:#065f46;"><strong>🎉 You can now:</strong></p>
                <ul style="margin:5px 0 0;color:#065f46;">
                  <li>Browse available tenders</li>
                  <li>Submit bids for published tenders</li>
                  <li>Track your bid status</li>
                </ul>
              </div>
              <div style="text-align:center;">
                <a href="${process.env.CLIENT_URL}/tenders" style="background:#2563eb;color:white;padding:10px 25px;text-decoration:none;border-radius:8px;font-weight:bold;">Browse Tenders</a>
              </div>
              <p style="color:#9ca3af;font-size:12px;margin-top:20px;text-align:center;">Welcome to the Hospital Procurement System!</p>
            </div>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Verification email sent to ${bidder.primaryContact.email}`);
      return { sent: true, message: 'Verification email sent' };

    } catch (error) {
      console.error('❌ Verification email error:', error.message);
      return { sent: false, message: error.message };
    }
  }
}

const notificationService = new NotificationService();
export default notificationService;