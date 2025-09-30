const nodemailer = require('nodemailer');
const crypto = require('crypto');

// ---------------------- Transporter ----------------------
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, 
    },
  });
};

// ---------------------- Token Generator ----------------------
const generateToken = () => crypto.randomBytes(32).toString('hex');

// ---------------------- Verification Email ----------------------
async function sendVerificationEmail(user, token) {
  try {
    const transporter = createTransporter();
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: '🔐 Verify Your Email - LifeLink Blood Bank',
      html: `<h3>Welcome ${user.name || user.organisationName || 'there'}!</h3>
             <p>Please verify your email by clicking the link below:</p>
             <a href="${verificationUrl}">Verify Email</a>`
    };
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error("Error sending verification email:", err);
    return false;
  }
}

// ---------------------- Password Reset ----------------------
async function sendPasswordResetEmail(user, token) {
  try {
    const transporter = createTransporter();
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: '🔑 Reset Your Password - LifeLink Blood Bank',
      html: `<h3>Hello ${user.name || user.organisationName || 'there'}</h3>
             <p>Click below to reset your password:</p>
             <a href="${resetUrl}">Reset Password</a>`
    };
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error("Error sending password reset email:", err);
    return false;
  }
}

// ---------------------- Donation Request ----------------------
async function sendDonationRequestEmail(organisation, donor, donationRequest) {
  try {
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: organisation.email,
      subject: `🩸 New Blood Donation Request - ${donor.bloodGroup}`,
      html: `<h3>Hello ${organisation.organisationName},</h3>
             <p>You have received a donation request from:</p>
             <p><strong>${donor.name}</strong> (${donor.bloodGroup})</p>
             <p>Contact: ${donor.phone || donor.email}</p>
             <p>Request Date: ${new Date(donationRequest.requestDate).toLocaleDateString()}</p>`
    };
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error("Error sending donation request email:", err);
    return false;
  }
}

async function sendDonationResponseEmail(donor, organisation, donationRequest) {
  try {
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: donor.email,
      subject: `📋 Donation Request ${donationRequest.status} - LifeLink`,
      html: `<h3>Hello ${donor.name},</h3>
             <p>Your request with ${organisation.organisationName} has been <strong>${donationRequest.status}</strong>.</p>
             ${donationRequest.responseNotes ? `<p>Notes: ${donationRequest.responseNotes}</p>` : ''}
             <p>Date: ${new Date(donationRequest.responseDate).toLocaleDateString()}</p>`
    };
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error("Error sending donation response email:", err);
    return false;
  }
}

// ---------------------- Emergency Emails ----------------------
async function sendEmergencyRequestEmail(donor, emergencyRequest) {
  try {
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: donor.email,
      subject: `🚨 URGENT: Emergency Blood Request - ${emergencyRequest.bloodGroup}`,
      html: `<h3>Dear ${donor.name},</h3>
             <p>An emergency request has been raised for your blood group <strong>${emergencyRequest.bloodGroup}</strong>.</p>
             <p><strong>Hospital:</strong> ${emergencyRequest.hospitalName}</p>
             <p><strong>Quantity:</strong> ${emergencyRequest.quantity} ml</p>
             <p><strong>Contact:</strong> ${emergencyRequest.contactPerson} (${emergencyRequest.contactPhone})</p>
             <p>Please respond immediately if you can help.</p>`
    };
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error("Error sending emergency request email:", err);
    return false;
  }
}

async function sendFollowUpEmail(donor, emergencyRequest) {
  try {
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: donor.email,
      subject: `✅ Emergency Request Completed - ${emergencyRequest.bloodGroup}`,
      html: `<h3>Hello ${donor.name},</h3>
             <p>The emergency request for <strong>${emergencyRequest.bloodGroup}</strong> has been successfully fulfilled.</p>
             <p>Thank you for being a life saver 🙏</p>`
    };
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error("Error sending follow-up email:", err);
    return false;
  }
}

// ---------------------- Exports ----------------------
module.exports = {
  generateToken,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendDonationRequestEmail,
  sendDonationResponseEmail,
  sendEmergencyRequestEmail,   // 🔴 added
  sendFollowUpEmail            // 🔴 added
};
