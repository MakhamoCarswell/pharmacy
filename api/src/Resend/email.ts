import { resend } from './resend.config';
import { PASSWORD_RESET_REQUEST_TEMPLATE,PASSWORD_RESET_SUCCESS_TEMPLATE, WELCOME_EMAIL_TEMPLATE, ACCOUNT_VERIFICATION_TEMPLATE, REGISTRATION_SUCCESS_TEMPLATE, VERIFICATION_LOGIN_TEMPLATE } from './emailTemplates';

// Email sender information
const sender = process.env.SENDER_EMAIL as string;

// Email sending functions
export const sendVerificationEmail = async (email: string, verificationToken: string) => {
    

    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Verify your email",
            html: ACCOUNT_VERIFICATION_TEMPLATE.replace("{verificationCode}", verificationToken),
            
        });
        console.log("Verification email sent successfully", response);
    } catch (error) {
        console.error("Error sending verification email", error);
        throw new Error(`Error sending verification email: ${error}`);
    }
};

export const sendWelcomeEmail = async (email: string, name: string) => {
    

   
    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Welcome",
            html:  WELCOME_EMAIL_TEMPLATE,
           
           
        });
        console.log("Password Welcome email sent successfully", response);
    } catch (error) {
        console.error("Error sending Welcome email", error);
        throw new Error(`Error sending Welcome email: ${error}`);
    }
};

export const sendPasswordResetEmail = async (email: string, resetURL: string) => {
    
    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Reset your password",
            html: PASSWORD_RESET_REQUEST_TEMPLATE.replace("{resetURL}", resetURL),
           
        });
        console.log("Password reset email sent successfully", response);
    } catch (error) {
        console.error("Error sending password reset email", error);
        throw new Error(`Error sending password reset email: ${error}`);
    }
};

export const sendResetSuccessEmail = async (email: string) => {
    

    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Password Reset Successful",
            html: PASSWORD_RESET_SUCCESS_TEMPLATE,
            
        });
        console.log("Password reset success email sent successfully", response);
    } catch (error) {
        console.error("Error sending password reset success email", error);
        throw new Error(`Error sending password reset success email: ${error}`);
    }
};

export const loginVerificationEmail = async (email: string, verificationToken: string) => {
   

    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Verify your email for login",
            html: VERIFICATION_LOGIN_TEMPLATE.replace("{verificationCode}", verificationToken),
            
        });
        console.log("Login verification email sent successfully", response);
    } catch (error) {
        console.error("Error sending login verification email", error);
        throw new Error(`Error sending login verification email: ${error}`);
    }
};

export const sendRegistrationEmail = async (email: string) => {
    const recipient = [{ email }];

    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Registration Successful",
            html: REGISTRATION_SUCCESS_TEMPLATE,
          
        });
        console.log("Registration email sent successfully", response);
    } catch (error) {
        console.error("Error sending registration email", error);
        throw new Error(`Error sending registration email: ${error}`);
    }
};

export const sendEmailVerification = async (email: string, resetURL: string) => {
    const recipient = [{ email }];

    try {
        const response = await resend.emails.send({
            from: sender,
            to: email,
            subject: "Verify Your Email",
            html: ACCOUNT_VERIFICATION_TEMPLATE.replace("{resetURL}", resetURL),
         
        });
        console.log("Email verification link sent successfully", response);
    } catch (error) {
        console.error("Error sending email verification", error);
        throw new Error(`Error sending email verification: ${error}`);
    }
};
