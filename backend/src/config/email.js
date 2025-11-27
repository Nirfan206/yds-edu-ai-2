const nodemailer = require("nodemailer");

// ------------------------------------------------------------
// 1️⃣ Create Email Transporter
// ------------------------------------------------------------
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: Number(process.env.EMAIL_PORT) === 465, // SSL for port 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false, // Important for shared hosting / SMTP errors
  },
});

// Test connection automatically (only in dev mode)
if (process.env.NODE_ENV !== "production") {
  transporter.verify((error) => {
    if (error) {
      console.log("❌ Email Config Error:", error.message);
    } else {
      console.log("📩 Email Server Ready");
    }
  });
}

// ------------------------------------------------------------
// 2️⃣ Reusable Send OTP Email
// ------------------------------------------------------------
const sendOTP = async (email, otp) => {
  try {
    const expire = process.env.OTP_EXPIRE_MINUTES || 10;

    const mailOptions = {
      from: `"YDS EduAI" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Your OTP for YDS EduAI Login",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
          <h2 style="color: #4F46E5; text-align: center;">Login OTP</h2>
          <p>Hello,</p>
          <p>Your OTP for logging into <strong>YDS EduAI</strong> is:</p>

          <div style="
            background: #F3F4F6;
            padding: 16px;
            text-align: center;
            border-radius: 8px;
            margin: 20px 0;
          ">
            <h1 style="color: #4F46E5; margin: 0; font-size: 34px; letter-spacing: 6px;">
              ${String(otp).slice(0, 6)}
            </h1>
          </div>

          <p>This OTP is valid for <strong>${expire} minutes</strong>.</p>
          <p style="color: #6B7280; font-size: 12px;">
            If you did not request this OTP, you can safely ignore this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("❌ Email Send Error:", error);
    throw new Error("Failed to send OTP email");
  }
};

module.exports = {
  transporter,
  sendOTP,
};
