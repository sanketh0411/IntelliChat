
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

const sendOTPEmail = async (email, otp) => {
    if (!process.env.EMAIL_FROM) {
        throw new Error("EMAIL_FROM is missing in backend .env");
    }

    await transporter.sendMail({
        from: `"IntelliChat" <${process.env.EMAIL_FROM}>`,
        to: email,
        subject: "Your IntelliChat Email Verification Code",
        text: `Your IntelliChat verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; color: #1e293b;">
                <h2 style="color: #2563eb;">Welcome to IntelliChat!</h2>
                <p>Use the verification code below to verify your email address.</p>
                <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; background: #eff6ff; padding: 18px; text-align: center; border-radius: 10px;">
                    ${otp}
                </div>
                <p>This code expires in <strong>5 minutes</strong>.</p>
                <p>If you did not request this code, you can ignore this email.</p>
                <hr />
                <p style="font-size: 12px; color: #64748b;">IntelliChat Email Verification</p>
            </div>
        `
    });
};

module.exports = sendOTPEmail;
