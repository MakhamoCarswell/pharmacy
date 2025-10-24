import { Request, Response } from "express";

export const getTests = async (req: Request, res: Response) => {
    try {
        // const tests = await res.json("hello")

        res.json("hello test");
    } catch (error) {
        res.status(500).json({ message: "Error retieving tests" })
    }
}