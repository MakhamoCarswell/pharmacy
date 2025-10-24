import type { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import dotenv from "dotenv"

dotenv.config()

// Extend the Express Request interface to include userId
declare global {
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

interface DecodedToken {
  userId: string
}

const verifyToken = (req: Request, res: Response, next: NextFunction): void => {
  const token = req.cookies.token

  if (!token) {
    res.status(401).json({ success: false, message: "Unauthorized - no token provided" })
    return
  }

  try {
    console.log("userId:", req.userId)
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as DecodedToken
    console.log("userId:", req.userId)

    if (!decoded) {
      res.status(401).json({ success: false, message: "Unauthorized - invalid token" })
      return
    }

    console.log("userId:", req.userId)
    req.userId = decoded.userId

    next()
  } catch (error) {
    console.log("Error in verifyToken ", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
}

export default verifyToken

