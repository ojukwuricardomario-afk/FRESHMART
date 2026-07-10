const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

// Base email template
const baseTemplate = (content, title) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f5f5f0; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #d48f00, #2d9e5f); padding: 32px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }
    .header span { color: #fff3b0; }
    .body { padding: 32px; }
    .footer { background: #f9f9f6; padding: 24px; text-align: center; border-top: 1px solid #eee; }
    .footer p { color: #888; font-size: 12px; margin: 4px 0; }
    .btn { display: inline-block; background: #d48f00; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .order-item { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
    .badge { display: inline-block; background: #fff6cc; color: #d48f00; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Fresh<span>Mart</span></h1>
    </div>
    <div class="body">${content}</div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} FreshMart. All rights reserved.</p>
      <p>Lagos, Nigeria | support@freshmart.com | +234-800-FRESH-MART</p>
    </div>
  </div>
</body>
</html>`;

// Send email
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to,
      subject,
      html,
      text: text || subject
    });
    console.log(`📧 Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('❌ Email send failed:', error.message);
    // Don't throw - email failure shouldn't break main flow
  }
};

// Email templates
const emailTemplates = {
  welcomeEmail: (user) => ({
    subject: `Welcome to FreshMart, ${user.firstName}! 🛒`,
    html: baseTemplate(`
      <h2>Hello ${user.firstName}! 👋</h2>
      <p>Welcome to <strong>FreshMart</strong> — your premium online supermarket. We're thrilled to have you on board!</p>
      <p>Start shopping our wide range of fresh groceries, household essentials, and much more — delivered right to your doorstep.</p>
      <a href="${process.env.CLIENT_URL}" class="btn">Start Shopping</a>
      <p style="color:#666; margin-top: 24px;">Need help? Reply to this email or visit our help center.</p>
    `, 'Welcome to FreshMart')
  }),

  emailVerification: (user, token) => ({
    subject: 'Verify your FreshMart account',
    html: baseTemplate(`
      <h2>Verify Your Email</h2>
      <p>Hello ${user.firstName},</p>
      <p>Please click the button below to verify your email address. This link expires in <strong>24 hours</strong>.</p>
      <a href="${process.env.CLIENT_URL}/verify-email?token=${token}" class="btn">Verify Email Address</a>
      <p style="color:#888; font-size: 13px; margin-top: 16px;">If you didn't create an account, you can safely ignore this email.</p>
    `, 'Verify Your Email')
  }),

  passwordReset: (user, token) => ({
    subject: 'Reset Your FreshMart Password',
    html: baseTemplate(`
      <h2>Reset Your Password</h2>
      <p>Hello ${user.firstName},</p>
      <p>You requested a password reset. Click the button below to create a new password. This link expires in <strong>30 minutes</strong>.</p>
      <a href="${process.env.CLIENT_URL}/reset-password?token=${token}" class="btn">Reset Password</a>
      <p style="color:#888; font-size: 13px; margin-top: 16px;">If you didn't request this, please ignore this email and your password will remain unchanged.</p>
    `, 'Reset Password')
  }),

  orderConfirmation: (user, order) => ({
    subject: `Order Confirmed! #${order.orderNumber} 🎉`,
    html: baseTemplate(`
      <h2>Order Confirmed! 🎉</h2>
      <p>Hello ${user.firstName}, your order has been confirmed!</p>
      <div style="background: #f9f9f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
        <p><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p><strong>Estimated Delivery:</strong> ${order.delivery.date ? new Date(order.delivery.date).toLocaleDateString('en-NG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'To be confirmed'}</p>
        <p><strong>Total:</strong> ₦${order.pricing.total.toLocaleString()}</p>
      </div>
      ${order.items.map(item => `
        <div class="order-item">
          <span>${item.name} × ${item.quantity}</span>
          <span>₦${((item.discountPrice || item.price) * item.quantity).toLocaleString()}</span>
        </div>
      `).join('')}
      <a href="${process.env.CLIENT_URL}/orders/${order._id}" class="btn">Track Your Order</a>
    `, 'Order Confirmed')
  }),

  orderStatusUpdate: (user, order, newStatus) => ({
    subject: `Order #${order.orderNumber} - ${newStatus.replace(/_/g, ' ').toUpperCase()}`,
    html: baseTemplate(`
      <h2>Order Status Update</h2>
      <p>Hello ${user.firstName}, your order status has been updated.</p>
      <div style="text-align: center; margin: 24px 0;">
        <span class="badge" style="font-size: 16px; padding: 10px 24px;">
          ${newStatus.replace(/_/g, ' ').toUpperCase()}
        </span>
      </div>
      <p><strong>Order:</strong> #${order.orderNumber}</p>
      <a href="${process.env.CLIENT_URL}/orders/${order._id}" class="btn">View Order Details</a>
    `, 'Order Update')
  })
};

module.exports = { sendEmail, emailTemplates };
