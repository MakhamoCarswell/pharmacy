import express from "express";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import { Server } from "socket.io";

// Routes Imports
import testRoutes from "./routes/test.routes";
import practitionerRouters from "../src/routes/practitioner.routes";
import practitionerContactPointRouters from "../src/routes/practitionerContactPoint.routes";
import stockRouters from "../src/routes/stock.routes";
import medicationRequestRouters from "../src/routes/medicationRequest.routes";
import medicationDispenseRouters from "../src/routes/medicationDispense.routes";
import patientRouters from "../src/routes/patient.routes";
import patientContactPointRouters from "../src/routes/patientContactPoint.routes";
import pharmacyRouters from "../src/routes/pharmacy.routes";
import pharmacyContactPointRouters from "../src/routes/pharmacyContactPoint.routes";
import locationsRouters from "../src/routes/pharmacyLocation.routes";
import medication from "../src/routes/medication.routes";
import admin from "../src/routes/admin.routes";
import authRouters from "../src/routes/auth.routes";
import auditRouters from "../src/routes/auditTrail.routes";
import chats from "../src/redix/routes/chat.routes";

import noti from "../src/redix/routes/notification.routes";

// Configurations
dotenv.config();
const app = express();
app.use(express.json());
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
app.use(morgan("common"));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(cors({ 
  origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:4000","https://pharmacy.connectedes.co.za", "https://doctor.pharmacy.connectedes.co.za"], // Frontend URL,
  credentials: true 
}));

// Routes
app.use("/api/test", testRoutes);
app.use("/api/practitioner", practitionerRouters);
app.use("/api/pract-contact-point", practitionerContactPointRouters);
app.use("/api/stock", stockRouters);
app.use("/api/med-req", medicationRequestRouters);
app.use("/api/med-dis", medicationDispenseRouters);
app.use("/api/patient", patientRouters);
app.use("/api/pat-contact-point", patientContactPointRouters);
app.use("/api/pharmacy", pharmacyRouters);
app.use("/api/pharm-contact-point", pharmacyContactPointRouters);
app.use("/api/pharmacy-location", locationsRouters);
app.use("/api/medication", medication);
app.use("/api/admin", admin);
app.use("/api/auth", authRouters);
app.use("/api/audit-trail", auditRouters);
app.use("/api/chat", chats);

app.use("/api/notification", noti);

// Create HTTP server
const server = createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true
  }
});

// Socket.IO connection handler
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Join room based on practitioner ID
  socket.on("join", (practitionerId: string) => {
    socket.join(practitionerId);
    console.log(`Practitioner ${practitionerId} joined their room`);
  });

  // Handle disconnection
  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Notification utility function
export const sendNotification = (notification: any) => {
  if (notification.sendTo.all) {
    // Broadcast to all connected clients
    io.emit("newNotification", notification);
  } else {
    // Send to specific practitioners
    Object.keys(notification.sendTo.special).forEach(practitionerId => {
      io.to(practitionerId).emit("newNotification", notification);
    });
  }
};

const port = Number(process.env.PORT) || 5008;
server.listen(port, "0.0.0.0", () => {
  console.log(`Pharmacy Server running on port ${port}`);
});