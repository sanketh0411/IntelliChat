
const sendBrevoEmail = async ({
    email,
    subject,
    textContent,
    htmlContent
}) => {
    if (!process.env.EMAIL_FROM) {
        throw new Error("EMAIL_FROM is missing in backend environment variables");
    }

    if (!process.env.BREVO_API_KEY) {
        throw new Error("BREVO_API_KEY is missing in backend environment variables");
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            accept: "application/json",
            "api-key": process.env.BREVO_API_KEY,
            "content-type": "application/json"
        },
        body: JSON.stringify({
            sender: {
                name: "IntelliChat",
                email: process.env.EMAIL_FROM
            },
            to: [{ email }],
            subject,
            textContent,
            htmlContent
        })
    });

    if (!response.ok) {
        const errorDetails = await response.text();
        console.error("Brevo API error:", errorDetails);
        throw new Error(`Brevo email failed with status ${response.status}`);
    }
};

// Existing registration OTP email
const sendOTPEmail = async (email, otp) => {
    await sendBrevoEmail({
        email,
        subject: "Your IntelliChat Email Verification Code",
        textContent: `Your IntelliChat verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
        htmlContent: `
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

// New password-reset email
const sendPasswordResetEmail = async (email, otp, resetLink) => {
    await sendBrevoEmail({
        email,
        subject: "Reset Your IntelliChat Password",
        textContent: `
You requested to reset your IntelliChat password.

Open this link to continue:
${resetLink}

Then enter this verification code: ${otp}

The link and code expire in 5 minutes.
If you did not request this, ignore this email.
        `,
        htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; color: #1e293b;">
                <h2 style="color: #2563eb;">Reset your password</h2>

                <p>We received a request to reset your IntelliChat password.</p>

                <div style="text-align: center; margin: 28px 0;">
                    <a href="${resetLink}"
                       style="background: #2563eb; color: white; padding: 14px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
                        Reset Password
                    </a>
                </div>

                <p>After opening the link, enter this verification code:</p>

                <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; background: #eff6ff; padding: 18px; text-align: center; border-radius: 10px;">
                    ${otp}
                </div>

                <p>This link and code expire in <strong>5 minutes</strong>.</p>

                <p>If you did not request a password reset, you can safely ignore this email.</p>

                <hr />

                <p style="font-size: 12px; color: #64748b;">
                    IntelliChat Password Security
                </p>
            </div>
        `
    });
};

module.exports = {
    sendOTPEmail,
    sendPasswordResetEmail
};
