import { Response } from 'express';
import jwt from 'jsonwebtoken';

const generateTokenAndSetCookie = (res: Response, userId: string, email: string, role: string): string => {
    const token = jwt.sign({ userId ,email, role}, process.env.JWT_SECRET as jwt.Secret, {
        expiresIn: "7d",
    });

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return token;
}

export default generateTokenAndSetCookie;
