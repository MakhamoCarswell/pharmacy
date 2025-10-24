import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import PharmacyDashboard from './pages/PharmacyDashboard';
import Messages from './pages/Messages';
import Settings from './pages/Settings';
import Logout from './pages/Log_Out';
import Prescriptions from './pages/Prescriptions';
import Home from './pages/home';
import PrescriptionDetails from './pages/PrescriptionsDetails';
import Login from './pages/Login';
import Pic from './pages/SendingPic';
import AddDispense from './components/cards/Prescriptions_Component/AddPrescription';
import EditPrescription from './components/cards/Prescriptions_Component/EditPrescription'
import NotiCentre from "./pages/NotificationCentre"
import NotificationDetail from './pages/NotificationDetail';
function App() {
  return (
    <Router>
      <Routes>
        {/* Default route shows login */}
        <Route path="/" element={<Login />} />
        <Route path="pic/:id" element={<Pic />} />
         <Route path="messages" element={<Messages />} />
          <Route path="messages/:correlationId?" element={<Messages />} />
          <Route path="messages/group/:correlationId?" element={<Messages />} />
        {/* Dashboard and nested routes under /dashboard */}
        <Route path="/dashboard" element={<PharmacyDashboard />}>
          <Route index element={<Home />} />
          <Route path="home" element={<Home />} />
          <Route path="prescriptions" element={<Prescriptions />} />
          <Route path="/dashboard/patients/:patientId" element={<PrescriptionDetails />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:correlationId?" element={<Messages />} />
          <Route path="pic/:id" element={<Pic />} />
          <Route path="settings" element={<Settings />} />
          <Route path="add-medication-request" element={<AddDispense />} />
          <Route path="edit-medication-request" element={<EditPrescription />} />
          <Route path="noti_centre" element={<NotiCentre />} />
           <Route path="noti_centre/:id" element={<NotificationDetail />} />
        </Route>
        <Route path="/logout" element={<Logout />} />
      </Routes>
    </Router>
  );
}

export default App;