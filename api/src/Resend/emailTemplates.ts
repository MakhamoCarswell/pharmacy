const WELCOME_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="x-apple-disable-message-reformatting" />
</head>
<div style="display:none;opacity:0;max-height:0;max-width:0">
  The platform for healthcare professionals to streamline pharmacy operations.
</div>
<div style="background-color:#5F51E8; padding: 20px; text-align: center;">
  <h1 style="color: white; margin: 0;">Welcome to Pharmacy Platform</h1>
</div>
<body style="background-color:#ffffff;font-family: Arial, sans-serif">
  <table align="center" style="max-width:37.5em;margin:0 auto;padding:20px 0 48px">
    <tr>
      <td>
        <p>Hi,</p>
        <p>Welcome to Pharmacy Platform! We're here to support your pharmacy and clinical operations with tools designed specifically for healthcare professionals.</p>
        <p>Key features include:</p>
        <ul>
          <li><b>Prescription Management</b>: Simplify issuing, tracking, and refilling scripts.</li>
          <li><b>Patient Coordination</b>: Collaborate securely with peers and support teams.</li>
          <li><b>Workflow Efficiency</b>: Automate routine tasks and stay compliant with healthcare standards.</li>
        </ul>
        <p>If you need assistance, our team is ready to help.</p>
        <p>Best regards,<br/>The Pharmacy Platform Team</p>
        <hr style="border-top:1px solid #ccc;margin:20px 0" />
      </td>
    </tr>
  </table>
</body>
</html>
`;

const VERIFICATION_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="font-family: Arial, sans-serif; max-width:600px; margin:auto; padding:20px;">
  <div style="background-color:#5F51E8; text-align:center; padding:20px;">
    <h1 style="color:white;">Verify Your Email</h1>
  </div>
  <div style="background:#f9f9f9; padding:20px;">
    <p>Hello,</p>
    <p>Thank you for registering with Pharmacy Platform. Please use the code below to verify your account:</p>
    <div style="text-align:center; margin:20px 0;">
      <span style="font-size:32px; font-weight:bold; color:#5F51E8;">{verificationCode}</span>
    </div>
    <p>This code is valid for 15 minutes. If you did not register, please ignore this email.</p>
    <p>Best regards,<br/>Pharmacy Platform Team</p>
    <p style="text-align:center; color:#888; font-size:0.8em;">This is an automated message, please do not reply.</p>
  </div>
</body>
</html>
`;

const PASSWORD_RESET_REQUEST_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="font-family: Arial, sans-serif; max-width:600px; margin:auto; padding:20px;">
  <div style="background-color:#5F51E8; text-align:center; padding:20px;">
    <h1 style="color:white;">Password Reset</h1>
  </div>
  <div style="background:#f9f9f9; padding:20px;">
    <p>Hello,</p>
    <p>We received a request to reset your password for the Pharmacy Platform account.</p>
    <p>Click the link below to reset your password:</p>
    <div style="text-align:center; margin:30px 0;">
      <a href="{resetURL}" style="background-color:#5F51E8; color:white; padding:12px 20px; text-decoration:none; border-radius:5px;">Reset Password</a>
    </div>
    <p>This link will expire in 1 hour. If you didn’t request this, please ignore the email.</p>
    <p>Best regards,<br/>Pharmacy Platform Team</p>
  </div>
</body>
</html>
`;

const PASSWORD_RESET_SUCCESS_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="font-family: Arial, sans-serif; max-width:600px; margin:auto; padding:20px;">
  <div style="background-color:#5F51E8; text-align:center; padding:20px;">
    <h1 style="color:white;">Password Reset Successful</h1>
  </div>
  <div style="background:#f9f9f9; padding:20px;">
    <p>Hello,</p>
    <p>Your password has been successfully reset.</p>
    <div style="text-align:center; margin:30px 0;">
      <div style="background-color:#5F51E8; color:white; width:50px; height:50px; border-radius:50%; display:inline-block; line-height:50px; font-size:30px;">✓</div>
    </div>
    <p>If you didn’t initiate this, please contact support.</p>
    <p>Best regards,<br/>Pharmacy Platform Team</p>
  </div>
</body>
</html>
`;

const VERIFICATION_LOGIN_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="font-family: Arial, sans-serif; max-width:600px; margin:auto; padding:20px;">
  <div style="background-color:#5F51E8; text-align:center; padding:20px;">
    <h1 style="color:white;">Verify Your Login</h1>
  </div>
  <div style="background:#f9f9f9; padding:20px;">
    <p>Hello,</p>
    <p>You are attempting to log in to Pharmacy Platform. Use the following verification code:</p>
    <div style="text-align:center; margin:30px 0;">
      <span style="font-size:32px; font-weight:bold; color:#5F51E8;">{verificationCode}</span>
    </div>
    <p>This code expires in 15 minutes. If this wasn’t you, please secure your account.</p>
    <p>Best regards,<br/>Pharmacy Platform Team</p>
  </div>
</body>
</html>
`;

const REGISTRATION_SUCCESS_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="font-family: Arial, sans-serif; max-width:600px; margin:auto; padding:20px;">
  <div style="background-color:#5F51E8; text-align:center; padding:20px;">
    <h1 style="color:white;">Registration Complete</h1>
  </div>
  <div style="background:#f9f9f9; padding:20px;">
    <p>Hello,</p>
    <p>Your registration with Pharmacy Platform has been completed successfully.</p>
    <div style="text-align:center; margin:30px 0;">
      <div style="background-color:#5F51E8; color:white; width:50px; height:50px; border-radius:50%; display:inline-block; line-height:50px; font-size:30px;">✓</div>
    </div>
    <p>If this was not you, please contact support immediately.</p>
    <p>Best regards,<br/>Pharmacy Platform Team</p>
  </div>
</body>
</html>
`;

const ACCOUNT_VERIFICATION_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="font-family: Arial, sans-serif; max-width:600px; margin:auto; padding:20px;">
  <div style="background-color:#5F51E8; text-align:center; padding:20px;">
    <h1 style="color:white;">Verify Your Account</h1>
  </div>
  <div style="background:#f9f9f9; padding:20px;">
    <p>Hello,</p>
    <p>Thank you for joining Pharmacy Platform. To activate your account, click the button below:</p>
    <div style="text-align:center; margin:30px 0;">
      <a href="{resetURL}" style="background-color:#5F51E8; color:white; padding:12px 20px; border-radius:5px; text-decoration:none;">Verify Account</a>
    </div>
    <p>Best regards,<br/>Pharmacy Platform Team</p>
  </div>
</body>
</html>
`;

export {
  ACCOUNT_VERIFICATION_TEMPLATE,
  WELCOME_EMAIL_TEMPLATE,
  PASSWORD_RESET_REQUEST_TEMPLATE,
  VERIFICATION_EMAIL_TEMPLATE,
  PASSWORD_RESET_SUCCESS_TEMPLATE,
  REGISTRATION_SUCCESS_TEMPLATE,
  VERIFICATION_LOGIN_TEMPLATE
};
