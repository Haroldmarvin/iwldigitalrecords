'use strict';

const express    = require('express');
const router     = express.Router();
const jwt        = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User       = require('../models/User');
const Invite     = require('../models/Invite');

// ── Auth middleware ────────────────────────────────────────────────────────
function protect(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer '))
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  try {
    // Decodes the token and attaches the user data (id, name, role) to req.user
    req.user = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
}

// ── Nodemailer transporter (Gmail) ─────────────────────────────────────────
function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

// ── Invite email HTML template ─────────────────────────────────────────────
function buildInviteEmail(inviterName, jobTitle, inviteUrl) {
  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <title>Invitation — IWL Digital Records</title>
  </head>
  <body style="margin:0;padding:0;background:#f9fafb;font-family:'Helvetica Neue',Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:40px 16px;">
      <tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">

          <tr>
            <td style="background:#0a5c3e;padding:32px 40px;text-align:center;">
              <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="background:rgba(255,255,255,0.15);border-radius:8px;padding:10px 14px;margin-right:12px;">
                    <span style="font-size:22px;">🛡️</span>
                  </td>
                  <td style="padding-left:12px;text-align:left;">
                    <div style="color:#ffffff;font-weight:700;font-size:18px;line-height:1.2;">IWL Digital Records</div>
                    <div style="color:rgba(255,255,255,0.7);font-size:11px;text-transform:uppercase;letter-spacing:0.05em;">Integrity Watch Liberia</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:40px 40px 32px;">
              <h1 style="margin:0 0 8px;font-size:26px;font-weight:700;color:#111827;">You're invited!</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#6b7280;line-height:1.6;">
                <strong style="color:#111827;">${inviterName}</strong> has invited you to join the 
                <strong style="color:#0a5c3e;">IWL Digital Records System</strong> 
                ${jobTitle ? `as <strong style="color:#111827;">${jobTitle}</strong>` : ''}.
              </p>

              <div style="background:#f0f7f4;border-left:4px solid #0a5c3e;border-radius:6px;padding:16px 20px;margin-bottom:28px;">
                <p style="margin:0;font-size:13px;color:#374151;line-height:1.6;">
                  Once you accept, you'll have access to the dashboard where you can manage documents, 
                  upload records, and collaborate with the IWL team.
                </p>
              </div>

              <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#0a5c3e;border-radius:8px;">
                    <a href="${inviteUrl}" 
                       style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;letter-spacing:-0.01em;">
                      Accept Invitation →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;font-size:13px;color:#6b7280;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin:0;font-size:12px;color:#0a5c3e;word-break:break-all;font-family:'Courier New',monospace;">
                ${inviteUrl}
              </p>
            </td>
          </tr>

          <tr>
            <td style="background:#f9fafb;padding:20px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;line-height:1.6;">
                This invitation expires in <strong>24 hours</strong>. If you did not expect this invitation, you can safely ignore this email.<br/>
                &copy; ${new Date().getFullYear()} Integrity Watch Liberia · IWL Digital Records System
              </p>
            </td>
          </tr>

        </table>
      </td></tr>
    </table>
  </body>
  </html>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
//  POST /api/invite/send
//  Admin sends an invite email to a new staff member
// ══════════════════════════════════════════════════════════════════════════
router.post('/send', protect, async (req, res) => {
  try {
    const { email, jobTitle } = req.body;

    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    // Check if user already exists
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists' });
    }

    // Invalidate any previous pending invite for this email
    await Invite.updateMany(
      { email: email.toLowerCase(), status: 'pending' },
      { status: 'expired' }
    );

    // Create new invite token and expiry
    const token     = Invite.generateToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // FIX: Extracting the name from the protected req.user.
    // If req.user.name is undefined, we use 'IWL Administrator' as a backup to pass validation.
    const senderName = req.user.name || 'IWL Administrator';

    const invite = await Invite.create({
      email:         email.toLowerCase(),
      jobTitle:      jobTitle || '',
      token,
      invitedBy:     req.user.id,
      invitedByName: senderName, // THIS FIXES THE VALIDATION ERROR
      expiresAt,
    });

    // Build invite URL
    const baseUrl   = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
    const inviteUrl = `${baseUrl}/register?token=${token}`;

    // Send email
    const transporter = createTransporter();
    await transporter.sendMail({
      from:    `"IWL Digital Records" <${process.env.GMAIL_USER}>`,
      to:      email,
      subject: 'You\'ve been invited to IWL Digital Records System',
      html:    buildInviteEmail(senderName, jobTitle, inviteUrl),
    });

    res.json({
      success: true,
      message: `Invitation sent to ${email}`,
      invite: {
        id:        invite._id,
        email:     invite.email,
        jobTitle:  invite.jobTitle,
        expiresAt: invite.expiresAt,
      },
    });

  } catch (err) {
    console.error('Invite send error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to send invitation. Check your console logs.' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  GET /api/invite/verify/:token
// ══════════════════════════════════════════════════════════════════════════
router.get('/verify/:token', async (req, res) => {
  try {
    const invite = await Invite.findOne({ token: req.params.token });

    if (!invite || !invite.isValid()) {
      return res.status(400).json({
        success: false,
        message: 'This invitation link is invalid or has expired.',
      });
    }

    res.json({
      success:  true,
      email:    invite.email,
      jobTitle: invite.jobTitle,
      invitedByName: invite.invitedByName,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  POST /api/invite/accept
// ══════════════════════════════════════════════════════════════════════════
router.post('/accept', async (req, res) => {
  try {
    const { token, name, password } = req.body;

    if (!token || !name || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const invite = await Invite.findOne({ token });
    if (!invite || !invite.isValid()) {
      return res.status(400).json({ success: false, message: 'Invitation link is invalid or has expired' });
    }

    const existing = await User.findOne({ email: invite.email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name:     name.trim(),
      email:    invite.email,
      password,
      role:     'staff',
      jobTitle: invite.jobTitle || '',
    });

    invite.status = 'accepted';
    await invite.save();

    const jwtToken = jwt.sign(
      { id: user._id, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      success: true,
      message: 'Account created successfully!',
      token:   jwtToken,
      user: {
        id:       user._id,
        name:     user.name,
        email:    user.email,
        role:     user.role,
        jobTitle: user.jobTitle || '',
      },
    });

  } catch (err) {
    console.error('Invite accept error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create account' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  GET /api/invite/staff-list
// ══════════════════════════════════════════════════════════════════════════
router.get('/staff-list', protect, async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    const invites = await Invite.find({ status: 'pending' }).sort({ createdAt: -1 });

    const staff = users.map(u => ({
      _id:      u._id,
      name:     u.name,
      email:    u.email,
      role:     u.role,
      jobTitle: u.jobTitle || '',
      joinedAt: u.createdAt,
      type:     'active',
    }));

    const pending = invites
      .filter(i => i.isValid())
      .map(i => ({
        _id:       i._id,
        email:     i.email,
        jobTitle:  i.jobTitle,
        invitedBy: i.invitedByName,
        expiresAt: i.expiresAt,
        type:      'pending',
      }));

    res.json({ success: true, staff, pending });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to load staff list' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  DELETE /api/invite/staff/:id
// ══════════════════════════════════════════════════════════════════════════
router.delete('/staff/:id', protect, async (req, res) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot remove yourself' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Staff member removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to remove staff member' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  DELETE /api/invite/cancel/:id
// ══════════════════════════════════════════════════════════════════════════
router.delete('/cancel/:id', protect, async (req, res) => {
  try {
    await Invite.findByIdAndUpdate(req.params.id, { status: 'expired' });
    res.json({ success: true, message: 'Invitation cancelled' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to cancel invitation' });
  }
});

module.exports = router;